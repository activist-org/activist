<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <div class="card-style p-5" data-testid="card-details">
    <div class="relative w-full flex-col">
      <ModalQRCodeBtn
        v-if="event"
        :firstParagraph="
          t('i18n.components._global.section_1_paragraph_1_event')
        "
        :linkUrl="eventLinkUrl"
        :name="event.name"
        reason-for-suggesting=""
        :second-paragraph="t('i18n.components._global.section_1_paragraph_1_2')"
        type="icon"
      />
      <div class="flex-col space-y-3">
        <h3 class="text-left font-display">
          {{ t("i18n.components.card_details.header") }}
        </h3>
        <div v-if="event" class="flex-col space-y-6 py-2">
          <div class="flex items-center gap-3">
            <MetaTagOrganization :organization="event.orgs" />
            <!-- TODO: Once we have more than one organization. -->
            <!-- <MetaTagOrganization
              v-for="(o, i) in event.orgs.slice(0, 1)"
              :key="i"
              :organization="o"
            />
            <button
              v-if="event.orgs.length > 1"
              @click="openModalOrganizationOverview({event: event})"
              @keydown.enter="openModalOrganizationOverview({event: event})"
              class="text-sm font-semibold text-black"
            >
              (+{{ event.orgs.length - 1 }} more)
            </button> -->
          </div>
          <!-- <MetaTagAttendance
            :numAttending="event.attendees ? event.attendees.length : 0"
            :label="t('i18n.components.card_details.attending')"
          /> -->
          <div class="flex items-center gap-5">
            <a
              v-if="event.onlineLocationLink"
              class="link-text ml-2 flex items-center gap-2 font-extrabold"
              :href="event.onlineLocationLink"
              target="_blank"
            >
              <Icon :name="IconMap.EXTERNAL_LINK" />
              <p class="link-text inline-link-underline ml-2 font-extrabold">
                {{ event.onlineLocationLink }}
              </p>
            </a>
            <MetaTagLocation
              v-if="event.physicalLocation"
              :location="
                event.physicalLocation.addressOrName.split(',')[0] ?? ''
              "
            />
            <p
              v-if="!event.onlineLocationLink && !event.physicalLocation"
              class="text-distinct-text"
            >
              {{ t("i18n.components.card_details.no_location") }}
            </p>
            <IconEdit
              @click="openModalLocationEvent({ entityId: event.id })"
              aria-labelledby="edit-event-location-label"
              :entity="event"
            />
            <span id="edit-event-location-label" hidden>
              {{ t("i18n.components.card_details.edit_location_aria_label") }}
            </span>
          </div>
          <div class="flex items-center gap-5">
            <MetaTagDates v-if="event.times" :dates="event.times" />
            <IconEdit
              @click="openModalScheduleEvent({ entityId: event.id })"
              aria-labelledby="edit-event-schedule-label"
              :entity="event"
            />
            <span id="edit-event-schedule-label" hidden>
              {{ t("i18n.components.card_details.edit_schedule_aria_label") }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  event?: CommunityEvent;
}>();

const { t } = useI18n();

const { openModal: openModalLocationEvent } =
  useModalHandlers("ModalLocationEvent");
const { openModal: openModalScheduleEvent } =
  useModalHandlers("ModalScheduleEvent");

const eventForLinkURL = computed(() => props.event);
const { linkUrl: eventLinkUrl } = useLinkURL({
  get event() {
    return eventForLinkURL?.value;
  },
});
</script>
