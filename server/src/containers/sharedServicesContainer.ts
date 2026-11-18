import ProfileController from '@/controllers/profileController';
import UsersController from '@/controllers/usersController';
import AuthMiddlewares from '@/middlewares/auth';
import PasswordService from '@/services/auth/passwordService';
import SessionService from '@/services/auth/sessionService';
import TokenService from '@/services/auth/tokenService';
import CloudinaryManagementService from '@/services/cloudinaryManagementService';
import ErrorsService from '@/services/errorsService';
import ProfileService from '@/services/profileService';
import UsersService from '@/services/usersService';
import FileValidatorService from '@/services/validators/fileValidatorService';
import StringRequestFieldValidatorService from '@/services/validators/stringRequestFieldValidatorService';
import UserFieldsValidatorService from '@/services/validators/userFieldsValidatorService';

const stringRequestFieldValidatorService = new StringRequestFieldValidatorService();
const fileValidatorService = new FileValidatorService();
const cloudinaryManagementService = new CloudinaryManagementService();
const passwordService = new PasswordService();
const sessionService = new SessionService();

const userFieldsValidatorService = new UserFieldsValidatorService({
  stringRequestFieldValidatorService,
  fileValidatorService,
  passwordService
});

const errorsService = new ErrorsService();

const usersService = new UsersService({
  userFieldsValidatorService,
  errorsService,
  cloudinaryManagementService,
  passwordService,
  sessionService
});

const profileService = new ProfileService();

const tokenService = new TokenService();

const authMiddlewares = new AuthMiddlewares({
  usersService,
  tokenService
});

const usersController = new UsersController(usersService);
const profileController = new ProfileController(profileService);

export {
  stringRequestFieldValidatorService,
  fileValidatorService,
  cloudinaryManagementService,
  passwordService,
  sessionService,
  userFieldsValidatorService,
  errorsService,
  usersService,
  profileService,
  tokenService,
  authMiddlewares,
  usersController,
  profileController
};