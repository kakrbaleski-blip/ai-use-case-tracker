import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { RedirectIfSignedIn, RequireAuth, RequireManager } from './components/RouteGuards'
import { Dashboard } from './pages/Dashboard'
import { EditUseCase } from './pages/EditUseCase'
import { Login } from './pages/Login'
import { MyUseCases } from './pages/MyUseCases'
import { NewUseCase } from './pages/NewUseCase'
import { ReviewUseCases } from './pages/ReviewUseCases'
import { SignUp } from './pages/SignUp'
import { UseCaseDetail } from './pages/UseCaseDetail'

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
          <Route path="/use-cases/new" element={<NewUseCase />} />
          <Route path="/use-cases/:id" element={<UseCaseDetail />} />
          <Route path="/use-cases/:id/edit" element={<EditUseCase />} />
          <Route element={<RequireManager />}>
            <Route path="/review" element={<ReviewUseCases />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
