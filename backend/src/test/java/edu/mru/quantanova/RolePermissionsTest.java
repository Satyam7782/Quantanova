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
}
