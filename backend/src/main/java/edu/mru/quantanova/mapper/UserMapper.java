package edu.mru.quantanova.mapper;

import edu.mru.quantanova.dto.UserSummaryDto;
import edu.mru.quantanova.entity.User;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    public UserSummaryDto toSummaryDto(User user) {
        if (user == null) {
            return null;
        }
        return new UserSummaryDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getStudentId(),
                user.getDepartment(),
                user.getAcademicYear(),
                user.getPhone(),
                user.getRole(),
                user.isActive(),
                user.getAvatarUrl()
        );
    }
}
