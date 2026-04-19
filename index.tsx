
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);

// Global Error Handlers for debugging
window.onerror = function(message, source, lineno, colno, error) {
  console.error('Global Error:', { message, source, lineno, colno, error });
  // If it's a script error, it's likely a CORS issue with an external script
  if (message === 'Script error.') {
    console.warn('Detected "Script error.". This is usually a CORS issue with an external script. Check if all external scripts have crossorigin="anonymous".');
  }
  return false;
};

window.onunhandledrejection = function(event) {
  console.error('Unhandled Rejection:', event.reason);
  if (event.reason && event.reason.message === 'Failed to fetch') {
    console.warn('Detected "Failed to fetch". This is usually a network issue or Supabase connectivity problem.');
  }
};

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);