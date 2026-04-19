
import { GovSiteState, Project } from '../types';
import { toast } from '../../utils/toast';

declare var XLSX: any;

const jsonToSheet = (data: any[], headers?: string[]) => {
    return XLSX.utils.json_to_sheet(data, { header: headers });
};

const getFileName = (base: string) => {
    const date = new Date().toISOString().split('T')[0];
    return `${base.replace(/ /g, '_')}_Backup_${date}.xlsx`;
};

export const exportAllDataAsExcel = async (state: GovSiteState) => {
    return new Promise<void>((resolve, reject) => {
        try {
            const wb = XLSX.utils.book_new();

            const metaSheet = jsonToSheet([{
                backupDate: new Date().toISOString(),
                appName: "Contract Works ERP",
                version: "1.0.0",
                totalProjects: state.projects.length,
                totalLedgers: state.ledgers.length,
            }]);
            XLSX.utils.book_append_sheet(wb, metaSheet, "Metadata");

            // Define which parts of the state to back up and their sheet names
            const sheetsToCreate = [
                { name: 'Projects', data: state.projects },
                { name: 'Supervisors', data: state.supervisors },
                { name: 'Vendors', data: state.vendors },
                { name: 'Ledgers', data: state.ledgers },
                { name: 'Ledger_Expenses', data: state.ledger_expenses },
                { name: 'Materials_Master', data: state.material_master },
                { name: 'Material_Purchases', data: state.material_purchases },
                { name: 'Plant_Master', data: state.plant },
                { name: 'Plant_Logs', data: state.plant_logs },
                { name: 'Vehicles_Master', data: state.vehicle_master },
                { name: 'Vehicle_Logs', data: state.vehicle_logs },
                { name: 'Other_Expenses', data: state.other_expenses },
                { name: 'Bills', data: state.bills },
                { name: 'Commissions', data: state.commissions },
                { name: 'Attachments', data: state.attachments.map(({file_content, ...rest}) => rest) }, // Exclude large file content
            ];

            sheetsToCreate.forEach(sheetInfo => {
                if (sheetInfo.data.length > 0) {
                    const sheet = jsonToSheet(sheetInfo.data);
                    XLSX.utils.book_append_sheet(wb, sheet, sheetInfo.name);
                }
            });

            XLSX.writeFile(wb, getFileName('ContractWorks_Full_Backup'));
            resolve();
        } catch (error) {
            reject(error);
        }
    });
};

export const exportProjectDataAsExcel = async (state: GovSiteState, project: Project) => {
     return new Promise<void>((resolve, reject) => {
        try {
            const wb = XLSX.utils.book_new();

            const metaSheet = jsonToSheet([{
                backupDate: new Date().toISOString(),
                projectName: project.name,
                projectId: project.id,
            }]);
            XLSX.utils.book_append_sheet(wb, metaSheet, "Metadata");

            const projectId = project.id;

            // Filter all data related to the project
            const linkedSupervisorIds = new Set(project.supervisor_ids);
            const linkedVendorIds = new Set(project.vendor_ids);
            const projectLedgerIds = new Set(state.ledgers.filter(l => l.project_id === projectId).map(l => l.id));

            const sheetsToCreate = [
                { name: 'Project', data: [project] },
                { name: 'Supervisors', data: state.supervisors.filter(s => linkedSupervisorIds.has(s.id)) },
                { name: 'Vendors', data: state.vendors.filter(v => linkedVendorIds.has(v.id)) },
                { name: 'Ledgers', data: state.ledgers.filter(l => l.project_id === projectId) },
                { name: 'Ledger_Expenses', data: state.ledger_expenses.filter(le => projectLedgerIds.has(le.ledger_id)) },
                { name: 'Material_Purchases', data: state.material_purchases.filter(d => d.project_id === projectId) },
                { name: 'Plant_Logs', data: state.plant_logs.filter(d => d.project_id === projectId) },
                { name: 'Vehicle_Logs', data: state.vehicle_logs.filter(d => d.project_id === projectId) },
                { name: 'Other_Expenses', data: state.other_expenses.filter(d => d.project_id === projectId) },
                { name: 'Bills', data: state.bills.filter(d => d.project_id === projectId) },
                { name: 'Commissions', data: state.commissions.filter(d => d.project_id === projectId) },
                { name: 'Attachments', data: state.attachments.filter(d => d.project_id === projectId).map(({file_content, ...rest}) => rest) },
            ];

            sheetsToCreate.forEach(sheetInfo => {
                if (sheetInfo.data.length > 0) {
                    const sheet = jsonToSheet(sheetInfo.data);
                    XLSX.utils.book_append_sheet(wb, sheet, sheetInfo.name);
                }
            });

            XLSX.writeFile(wb, getFileName(project.name));
            resolve();
        } catch (error) {
            reject(error);
        }
    });
};
