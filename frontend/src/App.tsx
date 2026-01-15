import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Tours from './pages/Tours';
import TourDetail from './pages/TourDetail';
import Calculator from './pages/Calculator';
import SpreadsheetCalculator from './pages/SpreadsheetCalculator';
import Quotations from './pages/Quotations';
import CLVAnalysis from './pages/CLVAnalysis';
import Forecasting from './pages/Forecasting';
import Settings from './pages/Settings';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="tours" element={<Tours />} />
          <Route path="tours/:id" element={<TourDetail />} />
          <Route path="calculator" element={<Calculator />} />
          <Route path="calculator/:tourId" element={<Calculator />} />
          <Route path="spreadsheet" element={<SpreadsheetCalculator />} />
          <Route path="spreadsheet/:tourId" element={<SpreadsheetCalculator />} />
          <Route path="quotations" element={<Quotations />} />
          <Route path="clv" element={<CLVAnalysis />} />
          <Route path="forecasting" element={<Forecasting />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
