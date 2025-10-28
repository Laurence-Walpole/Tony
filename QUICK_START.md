# Tony.js - Quick Start Guide 🚀

## What You've Got

Tony.js is now ready to use! Here's what's included:

- **tony.js** - The main library (< 10KB, zero dependencies)
- **README.md** - Complete documentation
- **example-counter.html** - Simple counter demo
- **example-async.html** - Async data fetching demo
- **example-todo.html** - Full todo app demo
- **test.js** - Test suite
- **package.json** - NPM package configuration
- **LICENSE** - MIT License

## Get Started in 30 Seconds

### Option 1: In the Browser

1. Open any of the example HTML files in your browser
2. Check the browser console to see reactive updates
3. Interact with the UI to see Tony.js in action!

**Simplest Example:**
```html
<!DOCTYPE html>
<html>
<head>
  <script src="tony.js"></script>
</head>
<body>
  <div id="count">0</div>
  <button id="increment">Increment</button>

  <script>
    const count = Tony.signal(0);
    
    Tony.effect(() => {
      document.getElementById('count').textContent = count.value;
    });
    
    document.getElementById('increment').onclick = () => {
      count.value++;
    };
  </script>
</body>
</html>
```

### Option 2: In Node.js

```javascript
const Tony = require('./tony.js');

// Create reactive state
const count = Tony.signal(0);
const doubled = Tony.computed(() => count.value * 2);

// Auto-run when dependencies change
Tony.effect(() => {
  console.log(`Count: ${count.value}, Doubled: ${doubled.value}`);
});

count.value = 5;  // Logs: "Count: 5, Doubled: 10"
```

## Core Concepts (5 Minutes)

### 1. Signals - Reactive Values
```javascript
const name = Tony.signal('Alice');
console.log(name.value);  // 'Alice'
name.value = 'Bob';       // Updates all dependencies
```

### 2. Computed - Derived Values
```javascript
const firstName = Tony.signal('John');
const lastName = Tony.signal('Doe');
const fullName = Tony.computed(() => `${firstName.value} ${lastName.value}`);
// fullName automatically updates when firstName or lastName changes
```

### 3. Effects - Side Effects
```javascript
Tony.effect(() => {
  console.log('Count is:', count.value);
  // Automatically re-runs when count changes
});
```

### 4. Async Effects - With Promises
```javascript
Tony.asyncEffect(async () => {
  const data = await fetch(`/api/user/${userId.value}`);
  console.log(data);
  // Automatically re-fetches when userId changes
});
```

### 5. Store - Grouped State
```javascript
const user = Tony.store({
  name: 'Alice',
  age: 25
});

user.state.age = 26;  // Updates reactively
user.update({ name: 'Bob', age: 30 });  // Batch update
```

## Try the Examples

### 1. Counter (Basics)
Open `example-counter.html` to see:
- Basic signals and computed values
- Effect auto-updates
- Event handling

### 2. Async Fetching
Open `example-async.html` to see:
- Async data fetching with loading states
- Debounced search input
- Resource management

### 3. Todo App (Complete Example)
Open `example-todo.html` to see:
- Complex state management
- Filtering and computed values
- LocalStorage persistence
- Full app architecture

## Common Patterns

### Pattern 1: Form Handling
```javascript
const email = Tony.signal('');
const isValid = Tony.computed(() => email.value.includes('@'));

Tony.effect(() => {
  document.getElementById('submit').disabled = !isValid.value;
});
```

### Pattern 2: Data Fetching
```javascript
const userId = Tony.signal(1);
const user = Tony.resource(async (id) => {
  const response = await fetch(`/api/users/${id}`);
  return response.json();
});

Tony.asyncEffect(() => {
  await user.refetch(userId.value);
});
```

### Pattern 3: Debounced Search
```javascript
const searchQuery = Tony.signal('');
const debouncedQuery = Tony.debounce(searchQuery, 300);

Tony.asyncEffect(async () => {
  if (!debouncedQuery.value) return;
  const results = await searchAPI(debouncedQuery.value);
  // Handle results
});
```

## Next Steps

1. **Read the full README.md** for complete API documentation
2. **Explore the examples** to see Tony.js in action
3. **Run the tests** with `node test.js`
4. **Start building** your own reactive application!

## Why Tony.js?

✅ **Zero dependencies** - Just vanilla JavaScript  
✅ **Tiny** - Under 10KB minified  
✅ **Simple** - Intuitive API, no magic  
✅ **Powerful** - Automatic dependency tracking  
✅ **Async-first** - Built-in async/await support  
✅ **Production-ready** - Includes cleanup, batching, and more

## Need Help?

- Check the **README.md** for detailed documentation
- Look at the **examples** for practical use cases
- Read the **test.js** file for more examples

---

**Built with ❤️ using Tony.js - Because reactive programming should be simple!**