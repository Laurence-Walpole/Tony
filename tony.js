/**
 * Tony.js - A lightweight, idiot-proof reactive framework
 * No external dependencies, clean async capabilities
 * @version 1.0.0
 */

(function(global) {
  'use strict';

  // Global context tracking
  let currentEffect = null;
  let currentComputed = null;
  const effectQueue = new Set();
  let isFlushing = false;

  /**
   * Signal - The core reactive primitive
   * Creates a reactive value that notifies subscribers when changed
   */
  function signal(initialValue) {
    let value = initialValue;
    const subscribers = new Set();

    const read = () => {
      // Track dependencies
      if (currentEffect) {
        subscribers.add(currentEffect);
        currentEffect.dependencies.add(subscribers);
      }
      if (currentComputed) {
        subscribers.add(currentComputed);
        currentComputed.dependencies.add(subscribers);
      }
      return value;
    };

    const write = (newValue) => {
      // Support updater functions
      if (typeof newValue === 'function') {
        newValue = newValue(value);
      }

      if (value !== newValue) {
        value = newValue;
        // Notify all subscribers
        subscribers.forEach(sub => {
          if (typeof sub === 'function') {
            queueEffect(sub);
          } else if (sub.notify) {
            sub.notify();
          }
        });
      }
    };

    return {
      get value() { return read(); },
      set value(v) { write(v); },
      peek() { return value; }, // Read without tracking
      update(fn) { write(fn); }
    };
  }

  /**
   * Computed - Derived reactive value
   * Automatically updates when dependencies change
   */
  function computed(fn) {
    let value;
    let dirty = true;
    const subscribers = new Set();
    const dependencies = new Set();

    const computedContext = {
      dependencies,
      notify() {
        dirty = true;
        subscribers.forEach(sub => {
          if (typeof sub === 'function') {
            queueEffect(sub);
          } else if (sub.notify) {
            sub.notify();
          }
        });
      }
    };

    const read = () => {
      if (dirty) {
        // Clear old dependencies
        dependencies.forEach(dep => dep.delete(computedContext));
        dependencies.clear();

        // Recompute with dependency tracking
        const prevComputed = currentComputed;
        currentComputed = computedContext;
        value = fn();
        currentComputed = prevComputed;
        dirty = false;
      }

      // Track this computed as a dependency
      if (currentEffect) {
        subscribers.add(currentEffect);
        currentEffect.dependencies.add(subscribers);
      }
      if (currentComputed) {
        subscribers.add(currentComputed);
        currentComputed.dependencies.add(subscribers);
      }

      return value;
    };

    return {
      get value() { return read(); },
      peek() { return value; }
    };
  }

  /**
   * Effect - Side effect that runs when dependencies change
   * Automatically tracks reactive dependencies
   */
  function effect(fn, options = {}) {
    const { immediate = true, cleanup } = options;
    let cleanupFn = cleanup;
    const dependencies = new Set();

    const execute = () => {
      // Run cleanup before re-execution
      if (cleanupFn) {
        cleanupFn();
        cleanupFn = null;
      }

      // Clear old dependencies
      dependencies.forEach(dep => dep.delete(execute));
      dependencies.clear();

      // Execute with dependency tracking
      const prevEffect = currentEffect;
      currentEffect = execute;
      currentEffect.dependencies = dependencies;

      try {
        const result = fn();
        // If the effect returns a cleanup function, store it
        if (typeof result === 'function') {
          cleanupFn = result;
        }
      } finally {
        currentEffect = prevEffect;
      }
    };

    if (immediate) {
      execute();
    }

    // Return dispose function
    return () => {
      if (cleanupFn) {
        cleanupFn();
      }
      dependencies.forEach(dep => dep.delete(execute));
      dependencies.clear();
    };
  }

  /**
   * Async Effect - Effect with async support
   * Handles promises and prevents race conditions
   */
  function asyncEffect(fn, options = {}) {
    const { immediate = true } = options;
    let currentExecution = 0;
    let cleanupFn = null;
    const dependencies = new Set();

    const execute = async () => {
      const executionId = ++currentExecution;

      // Run cleanup
      if (cleanupFn) {
        cleanupFn();
        cleanupFn = null;
      }

      // Clear old dependencies
      dependencies.forEach(dep => dep.delete(execute));
      dependencies.clear();

      // Execute with dependency tracking
      const prevEffect = currentEffect;
      currentEffect = execute;
      currentEffect.dependencies = dependencies;

      try {
        const result = await fn();
        
        // Only process result if this is still the latest execution
        if (executionId === currentExecution && typeof result === 'function') {
          cleanupFn = result;
        }
      } finally {
        currentEffect = prevEffect;
      }
    };

    if (immediate) {
      execute();
    }

    // Return dispose function
    return () => {
      currentExecution++; // Invalidate any pending executions
      if (cleanupFn) {
        cleanupFn();
      }
      dependencies.forEach(dep => dep.delete(execute));
      dependencies.clear();
    };
  }

  /**
   * Batch - Batch multiple updates together
   * Useful for performance when updating multiple signals
   */
  function batch(fn) {
    const prevFlushing = isFlushing;
    isFlushing = true;
    try {
      fn();
    } finally {
      isFlushing = prevFlushing;
      if (!isFlushing) {
        flushEffects();
      }
    }
  }

  /**
   * Queue an effect for execution
   */
  function queueEffect(effectFn) {
    effectQueue.add(effectFn);
    if (!isFlushing) {
      flushEffects();
    }
  }

  /**
   * Flush all queued effects
   */
  function flushEffects() {
    if (effectQueue.size === 0) return;

    isFlushing = true;
    const effects = Array.from(effectQueue);
    effectQueue.clear();

    for (const effectFn of effects) {
      effectFn();
    }
    isFlushing = false;

    // Flush any effects that were queued during execution
    if (effectQueue.size > 0) {
      flushEffects();
    }
  }

  /**
   * Store - Simple state management with multiple signals
   * Makes it easy to group related state
   */
  function store(initialState) {
    const state = {};
    const signals = {};

    for (const key in initialState) {
      signals[key] = signal(initialState[key]);
      Object.defineProperty(state, key, {
        get() { return signals[key].value; },
        set(v) { signals[key].value = v; },
        enumerable: true
      });
    }

    return {
      state,
      signals,
      update(updates) {
        batch(() => {
          for (const key in updates) {
            if (key in state) {
              state[key] = updates[key];
            }
          }
        });
      }
    };
  }

  /**
   * Resource - Async data fetching with reactive state
   * Handles loading, error, and data states automatically
   */
  function resource(fetcher, options = {}) {
    const { initialValue = null } = options;
    
    const data = signal(initialValue);
    const loading = signal(false);
    const error = signal(null);

    const refetch = async (...args) => {
      loading.value = true;
      error.value = null;

      try {
        const result = await fetcher(...args);
        data.value = result;
        return result;
      } catch (e) {
        error.value = e;
        throw e;
      } finally {
        loading.value = false;
      }
    };

    return {
      data,
      loading,
      error,
      refetch,
      get value() { return data.value; }
    };
  }

  /**
   * Debounce - Debounced signal updates
   * Useful for search inputs, etc.
   */
  function debounce(signal, delay) {
    let timeoutId = null;
    const debouncedSignal = signal(signal.peek());

    effect(() => {
      const value = signal.value;
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        debouncedSignal.value = value;
      }, delay);
    });

    return debouncedSignal;
  }

  /**
   * Throttle - Throttled signal updates
   * Ensures at most one update per time period
   */
  function throttle(signal, delay) {
    let lastRun = 0;
    let timeoutId = null;
    const throttledSignal = signal(signal.peek());

    effect(() => {
      const value = signal.value;
      const now = Date.now();

      if (now - lastRun >= delay) {
        throttledSignal.value = value;
        lastRun = now;
      } else {
        if (timeoutId) clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          throttledSignal.value = value;
          lastRun = Date.now();
        }, delay - (now - lastRun));
      }
    });

    return throttledSignal;
  }

  /**
   * Watch - Watch a signal or computed value
   * Simpler alternative to effect when you just want to react to changes
   */
  function watch(source, callback, options = {}) {
    const { immediate = false } = options;
    let oldValue;

    if (!immediate) {
      oldValue = source.value;
    }

    return effect(() => {
      const newValue = source.value;
      if (immediate || oldValue !== newValue) {
        callback(newValue, oldValue);
        oldValue = newValue;
      }
    }, { immediate: true });
  }

  // Export the API
  const Tony = {
    signal,
    computed,
    effect,
    asyncEffect,
    batch,
    store,
    resource,
    debounce,
    throttle,
    watch,
    version: '1.0.0'
  };

  // Export for different module systems
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Tony;
  } else if (typeof define === 'function' && define.amd) {
    define(() => Tony);
  } else {
    global.Tony = Tony;
  }

})(typeof window !== 'undefined' ? window : global);
