export interface Memory {
    id: number;
    content: string;
    category: string;
    created_at: string;
    updated_at: string;
}
export declare function saveMemory(content: string, category?: string): Memory;
export declare function searchMemories(query: string, limit?: number): Memory[];
export declare function listMemories(category?: string, limit?: number): Memory[];
export declare function deleteMemory(id: number): boolean;
export declare function getRecentMemories(limit?: number): Memory[];
//# sourceMappingURL=memory.d.ts.map