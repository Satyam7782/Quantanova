package edu.mru.quantanova.security;

import edu.mru.quantanova.security.RolePermissions.Permission;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * Spring Security SpEL helper used in @PreAuthorize("@perm.has(authentication, '...')").
 */
@Component("perm")
public class PermissionGuard {

    public boolean has(Authentication authentication, String permissionName) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }
        if (!(authentication.getPrincipal() instanceof CustomUserDetails userDetails)) {
            return false;
        }
        try {
            Permission permission = Permission.valueOf(permissionName);
            return RolePermissions.hasPermission(userDetails.getRole(), permission);
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
