package edu.mru.quantanova.entity;

import edu.mru.quantanova.entity.enums.EventStatus;
import edu.mru.quantanova.entity.enums.RegistrationStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "events")
public class Event extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "title", nullable = false, length = 180)
    private String title;

    @Column(name = "slug", nullable = false, unique = true, length = 200)
    private String slug;

    @Column(name = "description", nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "poster_url", length = 500)
    private String posterUrl;

    @Column(name = "event_datetime", nullable = false)
    private Instant eventDatetime;

    @Column(name = "event_end_datetime")
    private Instant eventEndDatetime;

    @Column(name = "venue", nullable = false, length = 200)
    private String venue;

    @Column(name = "eligibility", nullable = false, length = 250)
    private String eligibility;

    @Column(name = "registration_deadline", nullable = false)
    private Instant registrationDeadline;

    @Column(name = "seat_limit", nullable = false)
    private int seatLimit = 60;

    @Column(name = "allow_team_registration", nullable = false)
    private boolean allowTeamRegistration = false;

    @Column(name = "min_team_size", nullable = false)
    private int minTeamSize = 1;

    @Column(name = "max_team_size", nullable = false)
    private int maxTeamSize = 1;

    @Column(name = "cancellation_allowed", nullable = false)
    private boolean cancellationAllowed = true;

    @Column(name = "cancellation_cutoff_hours", nullable = false)
    private int cancellationCutoffHours = 24;

    @Enumerated(EnumType.STRING)
    @Column(name = "registration_status", nullable = false, length = 32)
    private RegistrationStatus registrationStatus = RegistrationStatus.OPEN;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_status", nullable = false, length = 32)
    private EventStatus eventStatus = EventStatus.UPCOMING;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getPosterUrl() { return posterUrl; }
    public void setPosterUrl(String posterUrl) { this.posterUrl = posterUrl; }
    public Instant getEventDatetime() { return eventDatetime; }
    public void setEventDatetime(Instant eventDatetime) { this.eventDatetime = eventDatetime; }
    public Instant getEventEndDatetime() { return eventEndDatetime; }
    public void setEventEndDatetime(Instant eventEndDatetime) { this.eventEndDatetime = eventEndDatetime; }
    public String getVenue() { return venue; }
    public void setVenue(String venue) { this.venue = venue; }
    public String getEligibility() { return eligibility; }
    public void setEligibility(String eligibility) { this.eligibility = eligibility; }
    public Instant getRegistrationDeadline() { return registrationDeadline; }
    public void setRegistrationDeadline(Instant registrationDeadline) { this.registrationDeadline = registrationDeadline; }
    public int getSeatLimit() { return seatLimit; }
    public void setSeatLimit(int seatLimit) { this.seatLimit = seatLimit; }
    public boolean isAllowTeamRegistration() { return allowTeamRegistration; }
    public void setAllowTeamRegistration(boolean allowTeamRegistration) { this.allowTeamRegistration = allowTeamRegistration; }
    public int getMinTeamSize() { return minTeamSize; }
    public void setMinTeamSize(int minTeamSize) { this.minTeamSize = minTeamSize; }
    public int getMaxTeamSize() { return maxTeamSize; }
    public void setMaxTeamSize(int maxTeamSize) { this.maxTeamSize = maxTeamSize; }
    public boolean isCancellationAllowed() { return cancellationAllowed; }
    public void setCancellationAllowed(boolean cancellationAllowed) { this.cancellationAllowed = cancellationAllowed; }
    public int getCancellationCutoffHours() { return cancellationCutoffHours; }
    public void setCancellationCutoffHours(int cancellationCutoffHours) { this.cancellationCutoffHours = cancellationCutoffHours; }
    public RegistrationStatus getRegistrationStatus() { return registrationStatus; }
    public void setRegistrationStatus(RegistrationStatus registrationStatus) { this.registrationStatus = registrationStatus; }
    public EventStatus getEventStatus() { return eventStatus; }
    public void setEventStatus(EventStatus eventStatus) { this.eventStatus = eventStatus; }
    public User getCreatedBy() { return createdBy; }
    public void setCreatedBy(User createdBy) { this.createdBy = createdBy; }
}
