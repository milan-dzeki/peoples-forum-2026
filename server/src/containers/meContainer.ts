import MeRouter from '@/routes/meRouter';
import {
  authMiddlewares,
  usersController,
  profileController
} from '@/containers/sharedServicesContainer';

const meRouter = new MeRouter({
  authMiddlewares,
  usersController,
  profileController
});

export { meRouter };