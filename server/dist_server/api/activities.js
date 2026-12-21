import { Router } from 'express';
const router = Router({ mergeParams: true });
router.get('/statistics/applications/:applicationid', (_req, res) => {
    return res.status(200).json([]);
});
export default router;
//# sourceMappingURL=activities.js.map