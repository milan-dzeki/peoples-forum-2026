import { Router } from 'express';
import AuthMiddlewares from '@/middlewares/auth';
import BlockedUsersController from '@/controllers/blockedUsersController';

interface Dependencies {
  authMiddlewares: AuthMiddlewares;
  blockedUsersController: BlockedUsersController;
}

class BlockedUsersRouter {
  public readonly router = Router();

  constructor(private readonly dependencies: Dependencies) {
    this.initRoutes();
  }

  private initRoutes(): void {
    const { authMiddlewares, blockedUsersController } = this.dependencies;

    this.router.use(authMiddlewares.isAuth);

    this.router.get('/', blockedUsersController.get);
    this.router.post('/', blockedUsersController.block);
    this.router.delete('/:targetUserId', blockedUsersController.unblock);
  }
}

export default BlockedUsersRouter;