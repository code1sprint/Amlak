## 2026-10-28T20:10:23Z
You are teamwork_victory_auditor.
Your working directory is /home/soheil/My/NextJs/AMLAK/.agents/teamwork/teamwork_victory_auditor_r4/
Your caller conversation ID is 57c080c1-cdc0-4983-b80b-e7af2730fc80

<original_task>
This is a single self-contained fix; keep it small and focused. Fix the property creation wizard validation error where selecting property type "ویلایی" (Villa) and advancing to the next step triggers the error "لطفاً این فیلدها را تکمیل کنید: عنوان ملک، نوع ویلا / سازه، موقعیت ملک", and audit and fix step transition validation across all property types (apartment, villa, commercial, land, etc.).

Working directory: /home/soheil/My/NextJs/AMLAK
Integrity mode: development

## Requirements

### R1. Fix Villa Step Transition Validation
In the property creation wizard, fix the validation issue where selecting property type "ویلایی" (Villa) and attempting to advance to the next step fails with the error "لطفاً این فیلدها را تکمیل کنید: عنوان ملک، نوع ویلا / سازه، موقعیت ملک". Ensure required field values are properly tracked and allow navigation to the subsequent step when valid values are entered.

### R2. Audit and Fix Step Validation Across All Property Types
Verify and fix step transition validation across all other property types (including apartment, commercial, land, etc.) in the property creation wizard to ensure required fields for each property type match the step's inputs and do not falsely block navigation.

## Acceptance Criteria

### Validation & Step Progression
- [ ] In the property creation wizard, selecting "ویلایی" and filling required fields allows advancing to the next step without the error "لطفاً این فیلدها را تکمیل کنید: عنوان ملک، نوع ویلا / سازه، موقعیت ملک".
- [ ] For all other property types (apartment, commercial, land, etc.), advancing to the next step succeeds when required fields are completed, without false-positive missing field errors.
- [ ] Missing field validation errors only appear when required fields for the active property type are actually incomplete or invalid.
</original_task>

The team claims the task is complete. Conduct an independent 3-phase audit:
1. Timeline audit
2. Cheating/anti-tampering detection
3. Independent test execution & code audit

Write your structured verdict (CONFIRMED or REJECTED) and detailed report to /home/soheil/My/NextJs/AMLAK/.agents/teamwork/teamwork_victory_auditor_r4/report.md and send a message back to caller (57c080c1-cdc0-4983-b80b-e7af2730fc80).
