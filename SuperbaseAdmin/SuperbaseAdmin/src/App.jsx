import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import SuperBaseLanding from './Components/LandingAuth/SuperBaseLanding'
import SuperBaseLogin from './Components/LandingAuth/SuperBaseAuth'
import SuperBaseLayout from './Components/superbase/SuperBaseLayout'

// Import your interior SuperBase pages
import SuperBaseDashboard from './Components/superbase/SuperBaseDashboard'
import SuperBaseEcoSystem from './Components/superbase/SuperBaseEcoSystem'
import { SuperbaseBuildProject } from './Components/superbase/SuperbaseBuildProject.jsx'
import SupabaseUser from './Components/superbase/SupabaseUser.jsx'
// import SuperBaseListings from './Components/superbase/SuperBaseListings'
// import SuperBaseBuildProjects from './Components/superbase/SuperBaseBuildProjects'
// import SuperBaseUsers from './Components/superbase/SuperBaseUsers'
import SuperBaseStaffPartners from './Components/superbase/SuperBaseStaffPartners'
import SuperBaseAccessControl from './Components/superbase/SuperBaseAccessControl.jsx'
import SuperBaseProfile from './Components/superbase/SuperBaseProfile.jsx'
import SuperBaseSettings from './Components/superbase/SuperBaseSettings.jsx'
import { useIdleLogout } from "./hooks/useIdleLogout";

function App() {
  const [count, setCount] = useState(0)
  const hasToken = Boolean(
    localStorage.getItem('superbase_token') ||
      localStorage.getItem('asamaria_partner_auth_token') ||
      localStorage.getItem('legal_token') ||
      localStorage.getItem('token')
  )

  useIdleLogout({
    timeoutMs: 15 * 60 * 1000,
    loginPath: "/superbase/login",
    enabled: hasToken,
  })

  return (
    <>
      <BrowserRouter>
        <Routes>
          {/* Public Entrance Routes */}
          <Route path="/" element={<SuperBaseLanding />} />
          <Route path="/superbase/login" element={<SuperBaseLogin />} />

          {/* SuperBase Admin Protected Layout Wrapper */}
          <Route element={<SuperBaseLayout />}>
            <Route path="/superbase/dashboard" element={<SuperBaseDashboard />} />
            <Route path="/superbase/listings" element={<SuperBaseEcoSystem/>} />
            <Route path="/superbase/build-projects" element={<SuperbaseBuildProject/>} />
            <Route path="/superbase/users" element={<SupabaseUser/>} />
            <Route path="/superbase/staff-partners" element={<SuperBaseStaffPartners />} />
            <Route path="/superbase/access-control" element={<SuperBaseAccessControl/>} />
            <Route path='/superbase/profile' element={<SuperBaseProfile/>}/>
            <Route path='/superbase/settings' element={<SuperBaseSettings/>}/>
          </Route>
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App