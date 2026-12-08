export class HandlerSuccess {
    public static success<TData = Record<string, never>>(
        message: string,
        data: TData = {} as TData
    ) {
        return {
            success: true,
            message,
            data
        }
    }
}