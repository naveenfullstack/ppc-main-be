import { Router } from 'express';
import { login } from './login';
import { signup } from './signup';
import { verify } from './verify';
import { forgetPassword } from './forget-password';
import { resetPassword } from './resetPassword';
import { verifyResetOtp } from './verifyResetOtp';
import { sendOTP, verifyOTP } from './twoStepLogin';
import { getUserById } from './getUserById';
import { updateUser } from './updateUser';
import { googleAuth } from './googleAuth';
import { jwtMiddleware } from '../../../shared/middleware/jwtMiddleware';

const router = Router();

// Authentication routes
router.post('/login', login);
router.post('/signup', signup);
router.post('/verify', verify);
router.post('/forget-password', forgetPassword);
router.post('/reset-password', jwtMiddleware, resetPassword);
router.post('/verify-reset-otp', jwtMiddleware, verifyResetOtp);
router.post('/two-step-login', jwtMiddleware, sendOTP);
router.post('/two-step-login/verify', jwtMiddleware, verifyOTP);
router.post('/google', googleAuth);

// User management routes
router.get('/user-detail', jwtMiddleware, getUserById);
router.put('/user', jwtMiddleware, updateUser);

export default router;
