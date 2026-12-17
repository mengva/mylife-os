import { ErrorHandler } from "./util.handleError";

export class HttpError extends Error {
    data?: any;
    statusCode: number;

    constructor(message: string, statusCode: any, data?: any) {
        super(message);
        this.name = 'HttpError';
        this.statusCode = Number.parseInt(statusCode);
        this.data = data;
        // Important: restore prototype chain
        Object.setPrototypeOf(this, HttpError.prototype);
    }
}

export class HttpErrorMessage extends Error {
    data: any;
    statusCode: number;

    constructor(message: string, statusCode: any) {
        super(message);
        this.name = 'HttpErrorMessage';
        this.statusCode = Number.parseInt(statusCode);
        // Important: restore prototype chain
        Object.setPrototypeOf(this, HttpError.prototype);
    }
}

export const getHttpError = (error: any) => {
    const message = ErrorHandler.getErrorMessage(error);
    if (error instanceof HttpError) {
        const statusCode = (error.statusCode.toString() || '400') as any;
        throw new HttpError(message, statusCode);
    }
    throw new HttpError(message, '400');
}