import { Route, Routes } from 'react-router-dom'
import Lock from '../pages/Lock'
import Auth from '../pages/Auth'
import Pair from '../pages/Pair'
import Today from '../pages/Today'
import PickLook from '../pages/PickLook'
import Capture from '../pages/Capture'
import Waiting from '../pages/Waiting'
import Strip from '../pages/Strip'
import Archive from '../pages/Archive'
import Us from '../pages/Us'
import RequireAuth from './RequireAuth'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Lock />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/pair" element={<RequireAuth><Pair /></RequireAuth>} />
      <Route path="/today" element={<RequireAuth><Today /></RequireAuth>} />
      <Route path="/pick" element={<RequireAuth><PickLook /></RequireAuth>} />
      <Route path="/capture" element={<RequireAuth><Capture /></RequireAuth>} />
      <Route path="/waiting" element={<RequireAuth><Waiting /></RequireAuth>} />
      <Route path="/strip" element={<RequireAuth><Strip /></RequireAuth>} />
      <Route path="/archive" element={<RequireAuth><Archive /></RequireAuth>} />
      <Route path="/us" element={<RequireAuth><Us /></RequireAuth>} />
    </Routes>
  )
}

export default AppRoutes
