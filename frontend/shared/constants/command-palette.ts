// SPDX-License-Identifier: AGPL-3.0-or-later
// Note: This could be in a Pinia store.
export const commandPaletteData = [
  {
    id: 1,
    category: "home",
    path: "home",
    iconName: "HOME",
    displayName: "i18n._global.home",
  },
  {
    id: 2,
    category: "events",
    path: "events",
    iconName: "EVENT",
    displayName: "i18n._global.events",
  },
  {
    id: 3,
    category: "organizations",
    path: "organizations",
    iconName: "ORGANIZATION",
    displayName: "i18n._global.organizations",
  },
  {
    id: 4,
    category: "create_modals",
    iconName: "EVENT",
    displayName: "i18n.components.empty_state.create_event",
    action: {
      type: "openModal",
      target: "ModalCreateEvent",
    },
  },
  {
    id: 5,
    category: "create_modals",
    iconName: "ORGANIZATION",
    displayName: "i18n.components.empty_state.create_organization",
    action: {
      type: "openModal",
      target: "ModalCreateOrganization",
    },
  },
];
