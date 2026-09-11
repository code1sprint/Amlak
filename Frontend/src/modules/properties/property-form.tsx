/**
 * AMLAK CRM — Property Form (legacy entry)
 * ----------------------------------------
 * The create/edit modal form has been replaced by the multi-step wizard.
 * This module re-exports the wizard for any remaining imports.
 */

export {
  PropertyWizard as PropertyForm,
  type PropertyWizardProps as PropertyFormProps,
} from "./wizard/property-wizard";
