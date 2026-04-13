import React, { useState, useEffect } from 'react';
import './App.css';

interface Todo {
  id: number;
  text: string;
  completed: boolean;
  editing?: boolean;
}

const App: React.FC = () => {
  const [todos, setTodos] = useState<Todo[]>(() => {
    const savedTodos = localStorage.getItem('todos');
    return savedTodos ? JSON.parse(savedTodos) : [];
  });
  const [inputValue, setInputValue] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  useEffect(() => {
    localStorage.setItem('todos', JSON.stringify(todos));
  }, [todos]);

  const addTodo = () => {
    if (inputValue.trim()) {
      setTodos([
        ...todos,
        {
          id: Date.now(),
          text: inputValue,
          completed: false
        }
      ]);
      setInputValue('');
    }
  };

  const deleteTodo = (id: number) => {
    setTodos(todos.filter(todo => todo.id !== id));
  };

  const toggleComplete = (id: number) => {
    setTodos(
      todos.map(todo =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  };

  const startEditing = (id: number) => {
    setTodos(
      todos.map(todo =>
        todo.id === id ? { ...todo, editing: true } : { ...todo, editing: false }
      )
    );
  };

  const saveEdit = (id: number, newText: string) => {
    setTodos(
      todos.map(todo =>
        todo.id === id ? { ...todo, text: newText, editing: false } : todo
      )
    );
  };

  const filteredTodos = todos.filter(todo => {
    if (filter === 'active') return !todo.completed;
    if (filter === 'completed') return todo.completed;
    return true;
  });

  const activeCount = todos.filter(todo => !todo.completed).length;

  return (
    <div className="app">
      <div className="container">
        <h1>Todo List</h1>
        <div className="input-container">
          <input
            type="text"
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && addTodo()}
            placeholder="Add a new task..."
          />
          <button onClick={addTodo}>Add</button>
        </div>
        
        <div className="filter-buttons">
          <button 
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            All
          </button>
          <button 
            className={filter === 'active' ? 'active' : ''}
            onClick={() => setFilter('active')}
          >
            Active
          </button>
          <button 
            className={filter === 'completed' ? 'active' : ''}
            onClick={() => setFilter('completed')}
          >
            Completed
          </button>
        </div>
        
        <ul className="todo-list">
          {filteredTodos.map(todo => (
            <li 
              key={todo.id} 
              className={`todo-item ${todo.completed ? 'completed' : ''} ${todo.editing ? 'editing' : ''}`}
            >
              {todo.editing ? (
                <EditTodo todo={todo} onSave={saveEdit} />
              ) : (
                <>
                  <div className="todo-content" onDoubleClick={() => startEditing(todo.id)}>
                    <input
                      type="checkbox"
                      checked={todo.completed}
                      onChange={() => toggleComplete(todo.id)}
                    />
                    <span>{todo.text}</span>
                  </div>
                  <div className="todo-actions">
                    <button onClick={() => startEditing(todo.id)}>Edit</button>
                    <button onClick={() => deleteTodo(todo.id)}>Delete</button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
        
        <div className="stats">
          <p>{activeCount} {activeCount === 1 ? 'task' : 'tasks'} left</p>
        </div>
      </div>
    </div>
  );
};

const EditTodo: React.FC<{ 
  todo: Todo; 
  onSave: (id: number, text: string) => void 
}> = ({ todo, onSave }) => {
  const [editValue, setEditValue] = useState(todo.text);
  
  const handleSave = () => {
    onSave(todo.id, editValue.trim());
  };
  
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      onSave(todo.id, todo.text);
    }
  };
  
  return (
    <div className="edit-container">
      <input
        type="text"
        value={editValue}
        onChange={e => setEditValue(e.target.value)}
        onKeyPress={handleKeyPress}
        onBlur={handleSave}
        autoFocus
      />
    </div>
  );
};

export default App;