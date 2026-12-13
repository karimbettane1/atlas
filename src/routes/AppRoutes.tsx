import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from '../components/ProtectedRoute';

import { HomePage } from '../pages/public/HomePage';
import { TeamsPage } from '../pages/public/TeamsPage';
import { TeamDetailsPage } from '../pages/public/TeamDetailsPage';
import { MatchesPage } from '../pages/public/MatchesPage';
import { ResultsPage } from '../pages/public/ResultsPage';
import { StandingsPage } from '../pages/public/StandingsPage';
import { StatisticsPage } from '../pages/public/StatisticsPage';
import { RulesPage } from '../pages/public/RulesPage';
import { AnnouncementsPage } from '../pages/public/AnnouncementsPage';

import { AdminLoginPage } from '../pages/admin/AdminLoginPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminTeamsPage } from '../pages/admin/AdminTeamsPage';
import { AdminMatchdaysPage } from '../pages/admin/AdminMatchdaysPage';
import { AdminFixturesPage } from '../pages/admin/AdminFixturesPage';
import { AdminMatchesPage } from '../pages/admin/AdminMatchesPage';
import { AdminResultsPage } from '../pages/admin/AdminResultsPage';
import { AdminStandingsPage } from '../pages/admin/AdminStandingsPage';
import { AdminPostersPage } from '../pages/admin/AdminPostersPage';
import { AdminAnnouncementsPage } from '../pages/admin/AdminAnnouncementsPage';
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Tournament Website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/teams" element={<TeamsPage />} />
        <Route path="/teams/:id" element={<TeamDetailsPage />} />
        <Route path="/matches" element={<MatchesPage />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/standings" element={<StandingsPage />} />
        <Route path="/statistics" element={<StatisticsPage />} />
        <Route path="/rules" element={<RulesPage />} />
        <Route path="/announcements" element={<AnnouncementsPage />} />
      </Route>

      {/* Admin Authentication */}
      <Route path="/admin/login" element={<AdminLoginPage />} />

      {/* Protected Administration Dashboard */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="teams" element={<AdminTeamsPage />} />
        <Route path="matchdays" element={<AdminMatchdaysPage />} />
        <Route path="fixtures" element={<AdminFixturesPage />} />
        <Route path="matches" element={<AdminMatchesPage />} />
        <Route path="results" element={<AdminResultsPage />} />
        <Route path="standings" element={<AdminStandingsPage />} />
        <Route path="posters" element={<AdminPostersPage />} />
        <Route path="announcements" element={<AdminAnnouncementsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
