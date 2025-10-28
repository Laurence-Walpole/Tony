# Tony.js 🎯

A lightweight, idiot-proof reactive framework with zero dependencies and clean async capabilities.

## Features

- ✨ **Zero Dependencies** - Pure vanilla JavaScript
- 🚀 **Lightweight** - Under 5KB minified
- 🎯 **Idiot-Proof** - Simple, intuitive API
- ⚡ **Reactive** - Automatic dependency tracking
- 🔄 **Async Support** - First-class async/await integration
- 🎨 **Flexible** - Works in browser and Node.js
- 🧹 **Automatic Cleanup** - Smart memory management

## Installation

### Browser (CDN)
```html
<script src="tony.js"></script>
```

### Node.js / Module
```javascript
const Tony = require('./tony.js');
// or
import Tony from './tony.js';
```

## Quick Start

```javascript
// Create a reactive signal
const count = Tony.signal(0);

// Create a computed value
const doubled = Tony.computed(() => count.value * 2);

// Create an effect that runs when dependencies change
Tony.effect(() => {
  console.log(`Count: ${count.value}, Doubled: ${doubled.value}`);
});

// Update the signal - effect runs automatically!
count.value = 5;  // Logs: "Count: 5, Doubled: 10"
```

## Core API

### signal(initialValue)

Creates a reactive value that notifies subscribers when changed.

```javascript
const name = Tony.signal('Alice');

// Read value
console.log(name.value);  // 'Alice'

// Write value
name.value = 'Bob';

// Update with function
name.update(prev => prev.toUpperCase());

// Peek without tracking dependencies
const current = name.peek();
```

### computed(fn)

Creates a derived reactive value that automatically updates when its dependencies change.

```javascript
const firstName = Tony.signal('John');
const lastName = Tony.signal('Doe');

const fullName = Tony.computed(() => 
  `${firstName.value} ${lastName.value}`
);

console.log(fullName.value);  // 'John Doe'

firstName.value = 'Jane';
console.log(fullName.value);  // 'Jane Doe'
```

### effect(fn, options?)

Runs a side effect whenever reactive dependencies change. Automatically tracks dependencies.

```javascript
const count = Tony.signal(0);

// Basic effect
const dispose = Tony.effect(() => {
  console.log('Count is:', count.value);
});

// Effect with cleanup
Tony.effect(() => {
  const id = setInterval(() => {
    console.log('Tick:', count.value);
  }, 1000);
  
  // Return cleanup function
  return () => clearInterval(id);
});

// Dispose when no longer needed
dispose();
```

**Options:**
- `immediate` (boolean): Run immediately? Default: `true`
- `cleanup` (function): Cleanup function to run before re-execution

### asyncEffect(fn, options?)

Like `effect`, but with full async/await support. Prevents race conditions automatically.

```javascript
const userId = Tony.signal(1);

Tony.asyncEffect(async () => {
  console.log('Fetching user:', userId.value);
  const response = await fetch(`/api/users/${userId.value}`);
  const user = await response.json();
  console.log('User loaded:', user);
});

// When userId changes, any pending requests are ignored
userId.value = 2;
```

### batch(fn)

Batches multiple signal updates into a single reactive update. Great for performance!

```javascript
const x = Tony.signal(0);
const y = Tony.signal(0);

Tony.effect(() => {
  console.log(`Position: ${x.value}, ${y.value}`);
});

// Without batch: logs twice
x.value = 10;
y.value = 20;

// With batch: logs once
Tony.batch(() => {
  x.value = 10;
  y.value = 20;
});
```

## Advanced API

### store(initialState)

Group related state together with a simple store.

```javascript
const userStore = Tony.store({
  name: 'Alice',
  age: 25,
  email: 'alice@example.com'
});

// Access as regular properties
console.log(userStore.state.name);  // 'Alice'

// Update individual properties
userStore.state.age = 26;

// Batch update multiple properties
userStore.update({
  name: 'Alice Smith',
  age: 27
});

// Access underlying signals if needed
userStore.signals.name.value = 'Alice Johnson';
```

### resource(fetcher, options?)

Async data fetching with automatic loading and error states.

```javascript
const userId = Tony.signal(1);

const userResource = Tony.resource(async (id) => {
  const response = await fetch(`/api/users/${id}`);
  return response.json();
});

// Load data
await userResource.refetch(userId.value);

// Access state
console.log(userResource.data.value);      // User data
console.log(userResource.loading.value);   // Loading state
console.log(userResource.error.value);     // Error state (if any)

// React to changes
Tony.effect(() => {
  if (userResource.loading.value) {
    console.log('Loading...');
  } else if (userResource.error.value) {
    console.log('Error:', userResource.error.value);
  } else {
    console.log('Data:', userResource.data.value);
  }
});
```

### watch(source, callback, options?)

Watch a signal or computed value and run a callback when it changes.

```javascript
const count = Tony.signal(0);

Tony.watch(count, (newValue, oldValue) => {
  console.log(`Changed from ${oldValue} to ${newValue}`);
});

count.value = 1;  // Logs: "Changed from 0 to 1"
```

**Options:**
- `immediate` (boolean): Run callback immediately with initial value? Default: `false`

### debounce(signal, delay)

Creates a debounced version of a signal.

```javascript
const searchInput = Tony.signal('');
const debouncedSearch = Tony.debounce(searchInput, 300);

Tony.effect(() => {
  // Only runs 300ms after user stops typing
  console.log('Search for:', debouncedSearch.value);
});

// Type quickly - effect only runs once after 300ms
searchInput.value = 'h';
searchInput.value = 'he';
searchInput.value = 'hel';
searchInput.value = 'hello';
```

### throttle(signal, delay)

Creates a throttled version of a signal.

```javascript
const scrollPosition = Tony.signal(0);
const throttledScroll = Tony.throttle(scrollPosition, 100);

window.addEventListener('scroll', () => {
  scrollPosition.value = window.scrollY;
});

Tony.effect(() => {
  // Runs at most once every 100ms
  console.log('Scroll position:', throttledScroll.value);
});
```

## Real-World Examples

### Counter App
```javascript
const count = Tony.signal(0);
const doubled = Tony.computed(() => count.value * 2);

Tony.effect(() => {
  document.getElementById('count').textContent = count.value;
  document.getElementById('doubled').textContent = doubled.value;
});

document.getElementById('increment').onclick = () => {
  count.value++;
};
```

### Todo List
```javascript
const todos = Tony.signal([]);
const filter = Tony.signal('all');  // 'all', 'active', 'completed'

const filteredTodos = Tony.computed(() => {
  const items = todos.value;
  switch (filter.value) {
    case 'active':
      return items.filter(todo => !todo.completed);
    case 'completed':
      return items.filter(todo => todo.completed);
    default:
      return items;
  }
});

const stats = Tony.computed(() => ({
  total: todos.value.length,
  active: todos.value.filter(t => !t.completed).length,
  completed: todos.value.filter(t => t.completed).length
}));

function addTodo(text) {
  todos.update(current => [
    ...current,
    { id: Date.now(), text, completed: false }
  ]);
}

function toggleTodo(id) {
  todos.update(current =>
    current.map(todo =>
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    )
  );
}

function deleteTodo(id) {
  todos.update(current => current.filter(todo => todo.id !== id));
}
```

### Data Fetching with Loading States
```javascript
const userId = Tony.signal(1);

const userResource = Tony.resource(async (id) => {
  const response = await fetch(`https://jsonplaceholder.typicode.com/users/${id}`);
  if (!response.ok) throw new Error('Failed to fetch user');
  return response.json();
});

// Automatically refetch when userId changes
Tony.asyncEffect(async () => {
  await userResource.refetch(userId.value);
});

// Render UI
Tony.effect(() => {
  const loading = userResource.loading.value;
  const error = userResource.error.value;
  const data = userResource.data.value;

  if (loading) {
    document.getElementById('user').innerHTML = '<p>Loading...</p>';
  } else if (error) {
    document.getElementById('user').innerHTML = `<p>Error: ${error.message}</p>`;
  } else if (data) {
    document.getElementById('user').innerHTML = `
      <h2>${data.name}</h2>
      <p>Email: ${data.email}</p>
      <p>Phone: ${data.phone}</p>
    `;
  }
});
```

### Form with Validation
```javascript
const form = Tony.store({
  email: '',
  password: '',
  confirmPassword: ''
});

const errors = Tony.computed(() => {
  const errs = {};
  
  if (form.state.email && !form.state.email.includes('@')) {
    errs.email = 'Invalid email address';
  }
  
  if (form.state.password && form.state.password.length < 8) {
    errs.password = 'Password must be at least 8 characters';
  }
  
  if (form.state.confirmPassword !== form.state.password) {
    errs.confirmPassword = 'Passwords do not match';
  }
  
  return errs;
});

const isValid = Tony.computed(() => 
  Object.keys(errors.value).length === 0 &&
  form.state.email &&
  form.state.password &&
  form.state.confirmPassword
);

// Update UI whenever errors change
Tony.effect(() => {
  const errorList = errors.value;
  // Update error messages in UI
  Object.keys(errorList).forEach(field => {
    const errorElement = document.getElementById(`${field}-error`);
    if (errorElement) {
      errorElement.textContent = errorList[field];
    }
  });
});
```

### Search with Debouncing
```javascript
const searchQuery = Tony.signal('');
const debouncedQuery = Tony.debounce(searchQuery, 300);
const searchResults = Tony.signal([]);
const isSearching = Tony.signal(false);

Tony.asyncEffect(async () => {
  const query = debouncedQuery.value;
  
  if (!query) {
    searchResults.value = [];
    return;
  }
  
  isSearching.value = true;
  
  try {
    const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
    const data = await response.json();
    searchResults.value = data.results;
  } catch (error) {
    console.error('Search failed:', error);
    searchResults.value = [];
  } finally {
    isSearching.value = false;
  }
});

// Bind to input
document.getElementById('search').addEventListener('input', (e) => {
  searchQuery.value = e.target.value;
});

// Display results
Tony.effect(() => {
  const results = searchResults.value;
  const searching = isSearching.value;
  
  if (searching) {
    document.getElementById('results').innerHTML = '<p>Searching...</p>';
  } else {
    document.getElementById('results').innerHTML = results
      .map(r => `<div>${r.title}</div>`)
      .join('');
  }
});
```

## Performance Tips

1. **Use `batch()` for multiple updates:**
   ```javascript
   Tony.batch(() => {
     signal1.value = newValue1;
     signal2.value = newValue2;
     signal3.value = newValue3;
   });
   ```

2. **Use `peek()` when you don't want to track dependencies:**
   ```javascript
   Tony.effect(() => {
     const current = signal.peek();  // Won't create dependency
     // Do something that shouldn't re-run when signal changes
   });
   ```

3. **Dispose effects when no longer needed:**
   ```javascript
   const dispose = Tony.effect(() => {
     // ...
   });
   
   // Later...
   dispose();
   ```

4. **Use `computed()` for expensive calculations:**
   ```javascript
   // Good - only recalculates when dependencies change
   const expensive = Tony.computed(() => {
     return complexCalculation(signal.value);
   });
   
   // Bad - recalculates every time it's accessed
   function getExpensive() {
     return complexCalculation(signal.value);
   }
   ```

## Browser Compatibility

Tony.js works in all modern browsers and Node.js environments that support:
- ES5+ (can be transpiled for older browsers)
- Promises (for async features)
- Proxy (optional, used internally but gracefully degrades)

## License

MIT License - Use freely in personal and commercial projects!

## Contributing

Contributions welcome! This is a simple, focused library - let's keep it that way.

## Why "Tony"?

Because reactive programming should be as reliable and straightforward as your friend Tony. No drama, no complications, just gets the job done. 🎯
