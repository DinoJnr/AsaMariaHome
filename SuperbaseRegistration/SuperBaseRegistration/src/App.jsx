import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import SuperBizPortal from './Components/SuperBizPortal'
import { useIdleLogout } from "./hooks/useIdleLogout";

function App() {
  const [count, setCount] = useState(0)
  const hasToken = Boolean(
    localStorage.getItem('superbiz_token') ||
      localStorage.getItem('superbase_token') ||
      localStorage.getItem('asamaria_partner_auth_token') ||
      localStorage.getItem('legal_token') ||
      localStorage.getItem('asamariahome_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('staff_token') ||
      localStorage.getItem('admin_token')
  )

  useIdleLogout({
    timeoutMs: 15 * 60 * 1000,
    loginPath: "/",
    enabled: hasToken,
  });

  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path='/' element={<SuperBizPortal/>}></Route>
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App