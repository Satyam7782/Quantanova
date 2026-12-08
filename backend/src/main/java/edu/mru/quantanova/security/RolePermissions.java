package edu.mru.quantanova.security;

import edu.mru.quantanova.entity.enums.Role;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/**
 * Central backend permission matrix for the six configurable administrative roles.
 */
public final class RolePermissions {

    public enum Permission {
        USERS_MANAGE,
        SETTINGS_MANAGE,
        AUDIT_LOGS_READ,
        APPLICATIONS_REVIEW,
        MEMBERS_READ,
        MEMBERS_MANAGE,
        EVENTS_MANAGE,
        ATTENDANCE_EXPORT,
        TEAMS_MANAGE,
        TECHNICAL_CONTENT_MANAGE,
        COMMITTEE_MANAGE,
        ANNOUNCEMENTS_MANAGE,
        GALLERY_MANAGE,
        CONTACT_MANAGE
    }

    private static final Map<Role, Set<Permission>> MATRIX = new EnumMap<>(Role.class);

    static {
        MATRIX.put(Role.SUPER_ADMIN, EnumSet.allOf(Permission.class));

        MATRIX.put(Role.PRESIDENT, EnumSet.of(
                Permission.AUDIT_LOGS_READ,
                Permission.APPLICATIONS_REVIEW,
                Permission.MEMBERS_READ,
                Permission.MEMBERS_MANAGE,
                Permission.EVENTS_MANAGE,
                Permission.ATTENDANCE_EXPORT,
                Permission.TEAMS_MANAGE,
                Permission.TECHNICAL_CONTENT_MANAGE,
                Permission.COMMITTEE_MANAGE,
                Permission.ANNOUNCEMENTS_MANAGE,
                Permission.GALLERY_MANAGE,
                Permission.CONTACT_MANAGE
        ));

        MATRIX.put(Role.VICE_PRESIDENT, EnumSet.of(
                Permission.AUDIT_LOGS_READ,
                Permission.APPLICATIONS_REVIEW,
                Permission.MEMBERS_READ,
                Permission.MEMBERS_MANAGE,
                Permission.EVENTS_MANAGE,
                Permission.ATTENDANCE_EXPORT,
                Permission.TEAMS_MANAGE,
                Permission.TECHNICAL_CONTENT_MANAGE,
                Permission.COMMITTEE_MANAGE,
                Permission.ANNOUNCEMENTS_MANAGE,
                Permission.GALLERY_MANAGE,
                Permission.CONTACT_MANAGE
        ));

        MATRIX.put(Role.TECHNICAL_ADMIN, EnumSet.of(
                Permission.MEMBERS_READ,
                Permission.TECHNICAL_CONTENT_MANAGE,
                Permission.ANNOUNCEMENTS_MANAGE,
                Permission.CONTACT_MANAGE
        ));

        MATRIX.put(Role.EVENT_ADMIN, EnumSet.of(
                Permission.MEMBERS_READ,
                Permission.EVENTS_MANAGE,
                Permission.ATTENDANCE_EXPORT,
                Permission.TEAMS_MANAGE,
                Permission.ANNOUNCEMENTS_MANAGE,
                Permission.GALLERY_MANAGE,
                Permission.CONTACT_MANAGE
        ));

        MATRIX.put(Role.MEDIA_ADMIN, EnumSet.of(
                Permission.MEMBERS_READ,
                Permission.ANNOUNCEMENTS_MANAGE,
                Permission.GALLERY_MANAGE,
                Permission.CONTACT_MANAGE
        ));
    }

    private RolePermissions() {}

    public static boolean hasPermission(Role role, Permission permission) {
        if (role == null || permission == null) {
            return false;
        }
        return MATRIX.getOrDefault(role, EnumSet.noneOf(Permission.class)).contains(permission);
    }

    public static Set<Permission> getPermissions(Role role) {
        return EnumSet.copyOf(MATRIX.getOrDefault(role, EnumSet.noneOf(Permission.class)));
    }
}
