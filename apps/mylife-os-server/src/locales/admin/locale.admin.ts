import type { Locale } from '@/server/server/trpc/trpc.context';

// Server-side admin messages (success toasts and business-rule errors), en + lo.
const messages = {
  en: {
    serverError: 'Something went wrong. Please try again.',
    userNotFound: 'This user was not found.',
    cannotManageSelf: 'You cannot change your own account here.',
    cannotManageUser: 'You do not have permission to manage this user.',
    cannotAssignRole: 'You do not have permission to give this role.',
    userCreated: 'User created.',
    emailTaken: 'This email is already used by another account.',
    phoneTaken: 'This phone number is already used by another account.',
    userActivated: 'Account activated.',
    userDeactivated: 'Account deactivated and signed out of all devices.',
    userRoleUpdated: 'Role updated.',
    userSessionsRevoked: 'Signed out of all devices.',
    auditUserCreated: 'Created user account',
    auditUserActivated: 'Activated user account',
    auditUserDeactivated: 'Deactivated user account',
    auditUserRoleUpdated: 'Changed user role',
    auditUserSessionsRevoked: 'Signed user out of all devices',
  },
  lo: {
    serverError: 'ເກີດຂໍ້ຜິດພາດ. ກະລຸນາລອງໃໝ່.',
    userNotFound: 'ບໍ່ພົບຜູ້ໃຊ້ນີ້.',
    cannotManageSelf: 'ທ່ານບໍ່ສາມາດປ່ຽນບັນຊີຂອງຕົນເອງຢູ່ບ່ອນນີ້.',
    cannotManageUser: 'ທ່ານບໍ່ມີສິດຈັດການຜູ້ໃຊ້ນີ້.',
    cannotAssignRole: 'ທ່ານບໍ່ມີສິດມອບບົດບາດນີ້.',
    userCreated: 'ສ້າງຜູ້ໃຊ້ແລ້ວ.',
    emailTaken: 'ອີເມວນີ້ຖືກໃຊ້ກັບບັນຊີອື່ນແລ້ວ.',
    phoneTaken: 'ເບີໂທນີ້ຖືກໃຊ້ກັບບັນຊີອື່ນແລ້ວ.',
    userActivated: 'ເປີດໃຊ້ບັນຊີແລ້ວ.',
    userDeactivated: 'ປິດບັນຊີ ແລະ ອອກຈາກລະບົບທຸກອຸປະກອນແລ້ວ.',
    userRoleUpdated: 'ປ່ຽນບົດບາດແລ້ວ.',
    userSessionsRevoked: 'ອອກຈາກລະບົບທຸກອຸປະກອນແລ້ວ.',
    auditUserCreated: 'ສ້າງບັນຊີຜູ້ໃຊ້',
    auditUserActivated: 'ເປີດໃຊ້ບັນຊີຜູ້ໃຊ້',
    auditUserDeactivated: 'ປິດບັນຊີຜູ້ໃຊ້',
    auditUserRoleUpdated: 'ປ່ຽນບົດບາດຜູ້ໃຊ້',
    auditUserSessionsRevoked: 'ໃຫ້ຜູ້ໃຊ້ອອກຈາກລະບົບທຸກອຸປະກອນ',
  },
} satisfies Record<Locale, Record<string, string>>;

export type AdminMessageKey = keyof typeof messages.en;

export const getAdminMessage = (locale: Locale | undefined, key: AdminMessageKey): string =>
  messages[locale ?? 'en']?.[key] ?? messages.en[key];
