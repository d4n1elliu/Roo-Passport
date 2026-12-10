import { z } from 'zod';
import { get } from './client';
import { RoleTemplateSchema, type RoleTemplate } from './schemas/posting';

export const ROLE_TEMPLATES_PATH = '/role-templates';

/** The roles organisers have saved from earlier postings. */
export const listRoleTemplates = (): Promise<RoleTemplate[]> => get(ROLE_TEMPLATES_PATH, z.array(RoleTemplateSchema));
