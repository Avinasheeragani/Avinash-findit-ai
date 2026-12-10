import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

try {
  const storedTheme = window.localStorage.getItem('findit_theme');
  const initialDark = storedTheme ? storedTheme === 'dark' : true;
  document.documentElement.classList.toggle('dark', initialDark);
} catch {
  document.documentElement.classList.add('dark');
}

createRoot(document.getElementById('root')!).render(<App />);
