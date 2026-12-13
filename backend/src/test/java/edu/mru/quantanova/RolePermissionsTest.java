package edu.mru.quantanova;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.security.RolePermissions;
import edu.mru.quantanova.security.RolePermissions.Permission;
import org.junit.jupiter.api.Test;

class RolePermissionsTest {

    @Test
    void superAdminHasAllPermissions() {
        for (Permission permission : Permission.values()) {
            assertTrue(RolePermissions.hasPermission(Role.SUPER_ADMIN, permission));
        }
    }

    @Test
    void studentHasNoAdminPermissions() {
        for (Permission permission : Permission.values()) {
            assertFalse(RolePermissions.hasPermission(Role.STUDENT, permission));
        }
    }

    @Test
    void eventAdminCannotManageUsersOrSettings() {
        assertTrue(RolePermissions.hasPermission(Role.EVENT_ADMIN, Permission.EVENTS_MANAGE));
        assertFalse(RolePermissions.hasPermission(Role.EVENT_ADMIN, Permission.USERS_MANAGE));
        assertFalse(RolePermissions.hasPermission(Role.EVENT_ADMIN, Permission.SETTINGS_MANAGE));
    }

    @Test
    void onlySuperAdminHasSettingsManageAcrossAllEightRoles() {
        assertTrue(RolePermissions.hasPermission(Role.SUPER_ADMIN, Permission.SETTINGS_MANAGE));
        for (Role role : Role.values()) {
            if (role != Role.SUPER_ADMIN) {
                assertFalse(
                        RolePermissions.hasPermission(role, Permission.SETTINGS_MANAGE),
                        "Only SUPER_ADMIN should hold SETTINGS_MANAGE, unexpected for " + role);
            }
        }
    }

    @Test
    void eightRoleLeastPrivilegeBoundariesHold() {
        assertTrue(RolePermissions.hasPermission(Role.PRESIDENT, Permission.AUDIT_LOGS_READ));
        assertTrue(RolePermissions.hasPermission(Role.PRESIDENT, Permission.MEMBERS_MANAGE));
        assertFalse(RolePermissions.hasPermission(Role.PRESIDENT, Permission.USERS_MANAGE));

        assertTrue(RolePermissions.hasPermission(Role.VICE_PRESIDENT, Permission.APPLICATIONS_REVIEW));
        assertFalse(RolePermissions.hasPermission(Role.VICE_PRESIDENT, Permission.USERS_MANAGE));

        assertTrue(RolePermissions.hasPermission(Role.TECHNICAL_ADMIN, Permission.TECHNICAL_CONTENT_MANAGE));
        assertFalse(RolePermissions.hasPermission(Role.TECHNICAL_ADMIN, Permission.GALLERY_MANAGE));

        assertTrue(RolePermissions.hasPermission(Role.MEDIA_ADMIN, Permission.GALLERY_MANAGE));
        assertFalse(RolePermissions.hasPermission(Role.MEDIA_ADMIN, Permission.EVENTS_MANAGE));

        for (Permission permission : Permission.values()) {
            assertFalse(RolePermissions.hasPermission(Role.MEMBER, permission));
        }
    }
}
