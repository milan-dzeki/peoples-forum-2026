import { Router } from 'express';
import formidable from 'express-formidable';
import UsersController from '@/controllers/usersController';
import AuthMiddlewares from '@/middlewares/auth';
import ProfileController from '@/controllers/profileController';

interface Dependencies {
  authMiddlewares: AuthMiddlewares;
  usersController: UsersController;
  profileController: ProfileController;
}

class MeRouter {
  public readonly router = Router();

  constructor(private readonly dependencies: Dependencies) {
    this.initRoutes();
  }

  private initRoutes(): void {
    const {
      authMiddlewares,
      usersController,
      profileController
    } = this.dependencies;

    this.router.use(authMiddlewares.isAuth);

    // User
    this.router.patch('/names', usersController.updateNames);
    this.router.post('/profile-image', formidable(), usersController.updateProfileImage);
    this.router.patch('/profile-image', usersController.removeProfileImage);
    this.router.patch('/password', usersController.changePassword);
    this.router.patch('/deactivation', usersController.deactivateAccount);

    // Profile
    this.router.get('/profile', profileController.getMeProfile);
    this.router.put('/profile', formidable(), profileController.update);
    this.router.patch('/profile/description', profileController.updateDescription);
    this.router.patch('/profile/occupation', profileController.updateOccupation);
    this.router.patch('/profile/hobbies', profileController.addHobbies);
    this.router.delete('/profile/hobbies', profileController.removeHobbies);
    this.router.put('/profile/hobbies', profileController.updateHobbies);
    this.router.post('/profile/banner', formidable(), profileController.updateBannerImage);
    this.router.delete('/profile/banner', profileController.removeBannerImage);
    this.router.put('/profile/location', profileController.updateLocation);
  }
}

export default MeRouter;