// App.tsx
import { RouterProvider } from 'react-router-dom';
import { routerConfig } from './routes';
export default function App() {
  return <RouterProvider 
    router={routerConfig} 
    fallbackElement={<p>Chargement…</p>}
    future={{ v7_startTransition: true }} 
  />;
}
