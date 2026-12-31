import { lazy, ReactNode, Suspense } from 'react';
import { createBrowserRouter, Navigate, RouterProvider, useLocation } from 'react-router';
import { PublicLayout } from './components/Layout';
import { RouteError } from './components/feedback';
import { ShellSkeleton } from './pages/manage/ShellSkeleton';
import { RouteSkeleton } from './pages/manage/skeletons';
import About from './pages/public/About';
import { EventPage, EventsPage } from './pages/public/Events';
import { CampaignPage, GivingPage, ReceiptPage } from './pages/public/Giving';
import Home from './pages/public/Home';
import Leadership from './pages/public/Leadership';
import { MinistriesPage, MinistryPage } from './pages/public/Ministries';
import ContactPage from './pages/public/Contact';
import { NotFoundPage, PrayerPage, PrivacyPage, SearchPage } from './pages/public/Misc';
import { NewsPage, NewsPostPage } from './pages/public/News';
import { ApplyPage, JoinPage } from './pages/public/Join';
import { SermonPage, SermonsPage } from './pages/public/Sermons';

// The management area is loaded on demand so visitors never download it.
const manage = () => import('./pages/manage/index');
const ManageRoot = lazy(() => manage().then((m) => ({ default: m.ManageRoot })));
const ManageShell = lazy(() => manage().then((m) => ({ default: m.ManageShell })));
const LoginPage = lazy(() => manage().then((m) => ({ default: m.LoginPage })));
const Dashboard = lazy(() => manage().then((m) => ({ default: m.Dashboard })));
const ResourceListRoute = lazy(() => manage().then((m) => ({ default: m.ResourceListRoute })));
const ResourceEditRoute = lazy(() => manage().then((m) => ({ default: m.ResourceEditRoute })));
const Taxonomy = lazy(() => manage().then((m) => ({ default: m.Taxonomy })));
const RequestsList = lazy(() => manage().then((m) => ({ default: m.RequestsList })));
const RequestDetail = lazy(() => manage().then((m) => ({ default: m.RequestDetail })));
const Donations = lazy(() => manage().then((m) => ({ default: m.Donations })));
const Media = lazy(() => manage().then((m) => ({ default: m.Media })));
const Users = lazy(() => manage().then((m) => ({ default: m.Users })));
const Settings = lazy(() => manage().then((m) => ({ default: m.Settings })));
const Audit = lazy(() => manage().then((m) => ({ default: m.Audit })));
const Account = lazy(() => manage().then((m) => ({ default: m.Account })));
const ApprovalsPage = lazy(() => manage().then((m) => ({ default: m.ApprovalsPage })));
const ApplicationsList = lazy(() => manage().then((m) => ({ default: m.ApplicationsList })));
const ApplicationDetail = lazy(() => manage().then((m) => ({ default: m.ApplicationDetail })));
const ClassesList = lazy(() => manage().then((m) => ({ default: m.ClassesList })));
const ClassNew = lazy(() => manage().then((m) => ({ default: m.ClassNew })));
const ClassPage = lazy(() => manage().then((m) => ({ default: m.ClassPage })));
const StudyList = lazy(() => manage().then((m) => ({ default: m.StudyList })));
const StudyNew = lazy(() => manage().then((m) => ({ default: m.StudyNew })));
const StudyPage = lazy(() => manage().then((m) => ({ default: m.StudyPage })));
const GroupsList = lazy(() => manage().then((m) => ({ default: m.GroupsList })));
const GroupNew = lazy(() => manage().then((m) => ({ default: m.GroupNew })));
const GroupPage = lazy(() => manage().then((m) => ({ default: m.GroupPage })));
const Reach = lazy(() => manage().then((m) => ({ default: m.Reach })));

const PageFallback = () => <RouteSkeleton pathname={useLocation().pathname} />;
const wait = (el: ReactNode) => <Suspense fallback={<PageFallback />}>{el}</Suspense>;
// While the management code loads (e.g. after a browser reload), show the outline of the sidebar and top bar.
const waitShell = (el: ReactNode) => <Suspense fallback={<ShellSkeleton />}>{el}</Suspense>;

const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    errorElement: <RouteError />,
    children: [
     {
      // A page that crashes keeps the site header and footer around the error message.
      errorElement: <RouteError />,
      children: [
      { path: '/', element: <Home /> },
      { path: '/about', element: <About /> },
      { path: '/leadership', element: <Leadership /> },
      { path: '/ministries', element: <MinistriesPage /> },
      { path: '/ministries/:slug', element: <MinistryPage /> },
      { path: '/sermons', element: <SermonsPage /> },
      { path: '/sermons/:slug', element: <SermonPage /> },
      { path: '/events', element: <EventsPage /> },
      { path: '/events/:slug', element: <EventPage /> },
      { path: '/news', element: <NewsPage /> },
      { path: '/news/:slug', element: <NewsPostPage /> },
      { path: '/giving', element: <GivingPage /> },
      { path: '/giving/receipt/:receiptId', element: <ReceiptPage /> },
      { path: '/giving/:slug', element: <CampaignPage /> },
      { path: '/contact', element: <ContactPage /> },
      { path: '/prayer', element: <PrayerPage /> },
      { path: '/join', element: <JoinPage /> },
      { path: '/join/:type', element: <ApplyPage /> },
      { path: '/privacy', element: <PrivacyPage /> },
      { path: '/search', element: <SearchPage /> },
      { path: '*', element: <NotFoundPage /> },
      ],
     },
    ],
  },
  {
    path: '/manage',
    element: waitShell(<ManageRoot />),
    errorElement: <RouteError />,
    children: [
      { path: 'login', element: <Suspense fallback={<div className="min-h-screen bg-slate-50" />}><LoginPage /></Suspense> },
      {
        element: waitShell(<ManageShell />),
        children: [
          // Errors inside a page keep the sidebar so staff can move on.
          {
            errorElement: <RouteError />,
            children: [
          { index: true, element: <Navigate to="/manage/dashboard" replace /> },
          { path: 'dashboard', element: wait(<Dashboard />) },
          { path: 'approvals', element: wait(<ApprovalsPage />) },
          { path: 'taxonomy', element: wait(<Taxonomy />) },
          { path: 'requests', element: wait(<RequestsList />) },
          { path: 'requests/:id', element: wait(<RequestDetail />) },
          { path: 'applications', element: wait(<ApplicationsList />) },
          { path: 'applications/:id', element: wait(<ApplicationDetail />) },
          { path: 'classes', element: wait(<ClassesList />) },
          { path: 'classes/new', element: wait(<ClassNew />) },
          { path: 'classes/:id', element: wait(<ClassPage />) },
          { path: 'groups', element: wait(<GroupsList />) },
          { path: 'groups/new', element: wait(<GroupNew />) },
          { path: 'groups/:id', element: wait(<GroupPage />) },
          { path: 'study', element: wait(<StudyList />) },
          { path: 'study/new', element: wait(<StudyNew />) },
          { path: 'study/:id', element: wait(<StudyPage />) },
          { path: 'reach', element: wait(<Reach />) },
          { path: 'donations', element: wait(<Donations />) },
          { path: 'media', element: wait(<Media />) },
          { path: 'users', element: wait(<Users />) },
          { path: 'settings', element: wait(<Settings />) },
          { path: 'audit', element: wait(<Audit />) },
          { path: 'account', element: wait(<Account />) },
          { path: ':resource', element: wait(<ResourceListRoute />) },
          { path: ':resource/:id', element: wait(<ResourceEditRoute />) },
            ],
          },
        ],
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
