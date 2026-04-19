import React, { useState, useMemo } from 'react';
import { AggregatedDocument, BusinessType } from '../types-general';
import { Card } from './Card';

interface GeneralDocumentsProps {
    documents: AggregatedDocument[];
}

const businessColors: Record<BusinessType, string> = {
    flyash: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
    paver: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    contract: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
};

const fileTypeIcons: Record<string, string> = {
    pdf: '📄',
    image: '🖼️',
    jpg: '🖼️',
    jpeg: '🖼️',
    png: '🖼️',
    doc: '📝',
    docx: '📝',
    xls: '📊',
    xlsx: '📊',
    default: '📎'
};

const getFileIcon = (fileType?: string): string => {
    if (!fileType) return fileTypeIcons.default;
    const type = fileType.toLowerCase();
    return fileTypeIcons[type] || fileTypeIcons.default;
};

export const GeneralDocuments: React.FC<GeneralDocumentsProps> = ({ documents }) => {
    const [filterBusiness, setFilterBusiness] = useState<BusinessType | 'all'>('all');
    const [filterCategory, setFilterCategory] = useState<string>('all');

    const categories = useMemo(() => {
        const cats = new Set<string>();
        documents.forEach(d => {
            if (d.category) cats.add(d.category);
        });
        return Array.from(cats).sort();
    }, [documents]);

    const filtered = useMemo(() => {
        let result = documents;
        if (filterBusiness !== 'all') result = result.filter(d => d.business === filterBusiness);
        if (filterCategory !== 'all') result = result.filter(d => d.category === filterCategory);
        return result.sort((a, b) => {
            const dateA = a.uploadedAt ? new Date(a.uploadedAt).getTime() : 0;
            const dateB = b.uploadedAt ? new Date(b.uploadedAt).getTime() : 0;
            return dateB - dateA;
        });
    }, [documents, filterBusiness, filterCategory]);

    return (
        <div className="space-y-4">
            {/* Filters */}
            <div className="flex gap-3 flex-wrap">
                <select
                    value={filterBusiness}
                    onChange={(e) => setFilterBusiness(e.target.value as BusinessType | 'all')}
                    className="px-3 py-2 text-sm bg-input-bg dark:bg-dark-input-bg border border-border dark:border-dark-border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                >
                    <option value="all">All Businesses</option>
                    <option value="flyash">FlyAsh</option>
                    <option value="paver">Paver</option>
                    <option value="contract">Contract</option>
                </select>
                {categories.length > 0 && (
                    <select
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className="px-3 py-2 text-sm bg-input-bg dark:bg-dark-input-bg border border-border dark:border-dark-border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                        <option value="all">All Categories</option>
                        {categories.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>
                )}
                <div className="ml-auto text-sm text-text-secondary dark:text-dark-text-secondary self-center">
                    {filtered.length} document{filtered.length !== 1 ? 's' : ''}
                </div>
            </div>

            {/* Document List */}
            {filtered.length === 0 ? (
                <Card title="Documents">
                    <p className="text-text-secondary dark:text-dark-text-secondary text-center py-8 text-sm">
                        No documents found across businesses.
                    </p>
                </Card>
            ) : (
                <div className="space-y-2">
                    {filtered.map((doc) => (
                        <div key={doc.id} className="bg-white dark:bg-dark-card rounded-xl p-4 border border-border dark:border-dark-border flex items-center gap-4">
                            <span className="text-2xl">{getFileIcon(doc.fileType)}</span>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-text-primary dark:text-dark-text-primary truncate">
                                    {doc.documentName}
                                </p>
                                <div className="flex items-center gap-2 mt-1 flex-wrap">
                                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${businessColors[doc.business]}`}>
                                        {doc.business.toUpperCase()}
                                    </span>
                                    {doc.category && (
                                        <span className="text-xs text-text-muted dark:text-dark-text-inactive">
                                            {doc.category}
                                        </span>
                                    )}
                                    {doc.uploadedAt && (
                                        <span className="text-xs text-text-muted dark:text-dark-text-inactive">
                                            {new Date(doc.uploadedAt).toLocaleDateString()}
                                        </span>
                                    )}
                                </div>
                                {doc.notes && (
                                    <p className="text-xs text-text-secondary dark:text-dark-text-secondary mt-1 truncate">
                                        {doc.notes}
                                    </p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
