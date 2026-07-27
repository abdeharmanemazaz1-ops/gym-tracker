import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout.jsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Performance from './pages/Performance.jsx';
import ExerciseDetail from './pages/ExerciseDetail.jsx';
import Planning from './pages/Planning.jsx';
import Goals from './pages/Goals.jsx';
import Calories from './pages/Calories.jsx';
import Settings from './pages/Settings.jsx';

function Wrapped({ children }) {
  return <ErrorBoundary>{children}</ErrorBoundary>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Wrapped><Dashboard /></Wrapped>} />
        <Route path="performance" element={<Wrapped><Performance /></Wrapped>} />
        <Route path="performance/:exerciseId" element={<Wrapped><ExerciseDetail /></Wrapped>} />
        <Route path="planning" element={<Wrapped><Planning /></Wrapped>} />
        <Route path="goals" element={<Wrapped><Goals /></Wrapped>} />
        <Route path="calories" element={<Wrapped><Calories /></Wrapped>} />
        <Route path="settings" element={<Wrapped><Settings /></Wrapped>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
