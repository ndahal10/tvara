import { Suspense } from 'react';
import Login from './signin';

export default function LoginPage() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}
