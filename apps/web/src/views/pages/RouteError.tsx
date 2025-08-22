// src/views/pages/RouteError.tsx
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
export default function RouteError() {
  const err = useRouteError();
  if (isRouteErrorResponse(err)) return <p>Erreur {err.status}: {err.statusText}</p>;
  return <p>Oups, un truc a cassé.</p>;
}
