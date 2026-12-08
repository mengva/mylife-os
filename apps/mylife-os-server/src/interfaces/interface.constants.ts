export type UserRoleDto = "SUPER_ADMIN" | "ADMIN" | "EDITOR" | "VIEWER";

export interface FilterDto {
    page: number;
    limit: number
}

export interface PaginationFilterDto {
    total: number;
    page: number;
    totalPage: number;
    limit: number;
}

export interface ServerResponseDto {
    success: boolean;
    message: string;
    data: Object;
}

export interface FileDto {
    fileData: string; // base64 string
    fileName: string;
    fileType: string;
    size: number; // in bytes
}