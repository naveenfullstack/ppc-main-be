import { Router } from 'express';
import { sendSingleEmail } from './sendEmail';

const router = Router();

router.post('/send', sendSingleEmail);

export default router;
