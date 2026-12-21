export declare class Team {
    id: number;
    orderId: number;
    leaderWorkerId: number;
    memberWorkerIds: number[] | null;
    status: number;
    depositAmount: string;
    lockedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
