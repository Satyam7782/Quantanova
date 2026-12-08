package edu.mru.quantanova.entity.enums;

/**
 * Platform roles. Public signup only issues STUDENT.
 * Administrative roles are strictly assigned by SUPER_ADMIN.
 */
public enum Role {
    STUDENT,
    MEMBER,
    SUPER_ADMIN,
    PRESIDENT,
    VICE_PRESIDENT,
    TECHNICAL_ADMIN,
    EVENT_ADMIN,
    MEDIA_ADMIN;

    public boolean isAdmin() {
        return this == SUPER_ADMIN
                || this == PRESIDENT
                || this == VICE_PRESIDENT
                || this == TECHNICAL_ADMIN
                || this == EVENT_ADMIN
                || this == MEDIA_ADMIN;
    }
}
