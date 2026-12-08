export interface IRefundInitializeResponse {
    status: boolean;
    message: string;
    data: {
        refund_reference: string,
        refund_date: string,
        status: string,
        payment_reference: string,
        reason: string,
        amount_returned: number,
    };
}

export interface IRefundPayload {
    amount: number;
    payment_reference: string;
    reference: string;
    reason: string;
    webhook_url?: string;
}

export interface IPayoutInitializeResponse {
    status: boolean;
    message: string;
    data: {
        amount: string,
        fee: string,
        currency: string,
        status: string,
        reference: string,
        narration: string,
        customer: {
            name: string,
            email: string,
        }
    };
}

export interface IPayoutPayload {
    reference: string;
    destination: {
        amount: number;
        currency: "NGN";
        customer: {
            name: string;
            email: string;
        };
        bank_account: {
            bank: string;
            account: string
        }
    }
}