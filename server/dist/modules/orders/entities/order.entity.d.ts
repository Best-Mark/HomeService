import { OrderStatus, OrderType, PaymentStatus } from '../../../common/constants';
export declare class Order {
    id: number;
    orderNo: string;
    type: OrderType;
    customerId: number;
    workerId: number | null;
    teamId: number | null;
    serviceType: string;
    description: string | null;
    attachments: string[] | null;
    amount: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    serviceAt: Date | null;
    durationHours: number | null;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    checkedInAt: Date | null;
    completedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
