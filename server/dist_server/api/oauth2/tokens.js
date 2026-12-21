import { Router } from 'express';
const router = Router({ mergeParams: true });
router.get('/', (_req, res) => {
    return res.status(200).json([]);
});
export default router;
//# sourceMappingURL=tokens.js.map