import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import DiseasesPage from "./pages/DiseasesPage";
import DiseaseDetailPage from "./pages/DiseaseDetailPage";
import HistoryPage from "./pages/HistoryPage";
import ModelPage from "./pages/ModelPage";
import NotFoundPage from "./pages/NotFoundPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="diseases" element={<DiseasesPage />} />
        <Route path="diseases/:id" element={<DiseaseDetailPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="model" element={<ModelPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
