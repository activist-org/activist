// SPDX-License-Identifier: AGPL-3.0-or-later
// Note: This could be in a Pinia store.
export const commandPaletteData = [
  {
    id: 1,
    category: "Jump To",
    path: "home",
    iconName: "HOME",
    displayName: "i18n._global.home",
  },

  {
    id: 2,
    category: "Jump To",
    path: "events",
    iconName: "EVENT",
    displayName: "i18n._global.events",
  },
  {
    id: 3,
    category: "Jump To",
    path: "organizations",
    iconName: "ORGANIZATION",
    displayName: "i18n._global.organizations",
  },
  {
    id: 4,
    category: "Actions",
    iconName: "EVENT",
    displayName: "i18n._global.create_event",
    action: {
      type: "openModal",
      target: "ModalCreateEvent",
    },
  },
  {
    id: 4,
    category: "organizations",
    path: "organizations",
    iconName: "ORGANIZATION",
    displayName: "i18n._global.organizations",
  },
  {
    id: 5,
    category: "Actions",
    iconName: "ORGANIZATION",
    displayName: "i18n._global.create_organization",
    action: {
      type: "openModal",
      target: "ModalCreateOrganization",
    },
  },
];
