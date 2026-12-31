import { useParams } from 'react-router';
import { Empty } from '../../components/ui';
import { ResourceEdit, ResourceList } from './ResourceManager';
import { RESOURCE_DEFS } from './resources';

export { default as Account } from './Account';
export { default as Audit } from './Audit';
export { default as Dashboard } from './Dashboard';
export { default as Donations } from './Donations';
export { LoginPage, ManageRoot, ManageShell } from './ManageLayout';
export { default as Media } from './Media';
export { RequestDetail, RequestsList } from './Requests';
export { ApprovalsPage } from './Notifications';
export { ApplicationDetail, ApplicationsList } from './Applications';
export { ClassesList, ClassNew, ClassPage } from './Classes';
export { GroupNew, GroupPage, GroupsList } from './Groups';
export { default as Reach } from './Reach';
export { StudyList, StudyNew, StudyPage } from './Study';
export { default as Settings } from './Settings';
export { default as Taxonomy } from './Taxonomy';
export { default as Users } from './Users';

export function ResourceListRoute() {
  const { resource } = useParams();
  const def = resource ? RESOURCE_DEFS[resource] : undefined;
  return def ? <ResourceList key={def.path} def={def} /> : <Empty>Unknown section.</Empty>;
}

export function ResourceEditRoute() {
  const { resource } = useParams();
  const def = resource ? RESOURCE_DEFS[resource] : undefined;
  return def ? <ResourceEdit def={def} /> : <Empty>Unknown section.</Empty>;
}
