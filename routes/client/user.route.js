// Route tài khoản: prefix /user
const express = require('express');
const controller = require('../../controllers/client/user.controller');
const { requireAuth, guestOnly } = require('../../middlewares/client/auth.middleware');
const limit = require('../../middlewares/client/rate-limit.middleware');

const router = express.Router();

router.get('/login', guestOnly, controller.login);
router.post('/login', guestOnly, limit.login, controller.loginPost);

router.get('/register', guestOnly, controller.register);
router.post('/register', guestOnly, limit.register, controller.registerPost);

router.post('/logout', controller.logout);

router.get('/forgot-password', guestOnly, controller.forgot);
router.post('/forgot-password', guestOnly, limit.otpRequest, controller.forgotPost);
router.get('/reset-password', guestOnly, controller.reset);
router.post('/reset-password', guestOnly, limit.otpVerify, controller.resetPost);

router.get('/profile', requireAuth, controller.profile);
router.post('/profile', requireAuth, controller.profilePost);
router.post('/profile/doi-mat-khau', requireAuth, limit.password, controller.changePasswordPost);

router.get('/saved', requireAuth, controller.saved);
router.post('/saved/:id', requireAuth, controller.toggleSaved);

module.exports = router;
