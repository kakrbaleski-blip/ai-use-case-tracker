import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { RedirectIfSignedIn, RequireAuth } from './components/RouteGuards'
import { Login } from './pages/Login'
import { MyUseCases } from './pages/MyUseCases'
import { SignUp } from './pages/SignUp'

export default function App() {
  return (
    <Routes>
      <Route element={<RedirectIfSignedIn />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/" element={<MyUseCases />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
