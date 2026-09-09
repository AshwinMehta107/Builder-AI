import { Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Authpage from './pages/Authpage.jsx'
import Builderpage from './pages/Builderpage.jsx'
import Homepage from './pages/Homepage.jsx'
import { AuthLayout, GuestLayout } from './pages/Layout.jsx'
import PreviewPage from './pages/PreviewPage.jsx'
import PublishPage from './pages/PublishPage.jsx'

// Login Routes
const App = () => {

  return (
    <>
      <Toaster position="top-center" />
      <Routes>
    {/* login routes */}
    <Route element={<GuestLayout />}>
      <Route path="/login" element={<Authpage mode="login" />} />
      <Route path="/register" element={<Authpage mode="register" />} />
    </Route>

    {/* protected Route */}
    <Route element={<AuthLayout />}>
      <Route path="/" element={<Homepage />} />
      <Route path="/builder/:id" element={<Builderpage />} />
      <Route path="/preview/:id" element={<PreviewPage />} />
      <Route path="/publish/:id" element={<PublishPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default App
