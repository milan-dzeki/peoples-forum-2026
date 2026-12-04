import BlockedUsersRouter from '@/routes/blockedUsersRouter';
import BlockedUsersController from '@/controllers/blockedUsersController';
import BlockedUsersService from '@/services/blockedUsersService';
import { usersService, authMiddlewares } from './sharedServicesContainer';

const blockedUsersService = new BlockedUsersService(usersService);
const blockedUsersController = new BlockedUsersController(blockedUsersService);

const blockedUsersRouter = new BlockedUsersRouter({
  authMiddlewares,
  blockedUsersController
});

export { blockedUsersRouter };