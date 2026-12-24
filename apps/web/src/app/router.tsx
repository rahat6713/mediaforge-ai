import { createBrowserRouter, Navigate } from "react-router-dom";
import { DashboardPage } from "../features/dashboard/pages/DashboardPage";
import { NotFoundPage } from "./NotFoundPage";
import { RootLayout } from "./RootLayout";
import { UpcomingFeaturePage } from "./UpcomingFeaturePage";

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: "dashboard", element: <DashboardPage /> },
      { path: "projects", element: <UpcomingFeaturePage /> },
      { path: "media", element: <UpcomingFeaturePage /> },
      { path: "studio", element: <UpcomingFeaturePage /> },
      { path: "video", element: <UpcomingFeaturePage /> },
      { path: "image", element: <UpcomingFeaturePage /> },
      { path: "audio", element: <UpcomingFeaturePage /> },
      { path: "animation", element: <UpcomingFeaturePage /> },
      { path: "subtitles", element: <UpcomingFeaturePage /> },
      { path: "workflows", element: <UpcomingFeaturePage /> },
      { path: "agents", element: <UpcomingFeaturePage /> },
      { path: "plugins", element: <UpcomingFeaturePage /> },
      { path: "jobs", element: <UpcomingFeaturePage /> },
      { path: "usage", element: <UpcomingFeaturePage /> },
      { path: "settings", element: <UpcomingFeaturePage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
