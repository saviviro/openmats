import { describe, expect, it } from "vitest";

import seriesData from "../data/event-series.json";
import templatesData from "../data/event-templates.json";
import sourceRegistryData from "../data/source-registry.json";
import eventsData from "../src/data/events.json";
import {
  PUBLICATION_HORIZON_DAYS,
  addIsoDays,
  buildPublishedEvents,
  helsinkiOffset,
} from "./materialize-events.mjs";

describe("event materialization", () => {
  it("shows the Loop holiday listing once without extending the autumn schedule", () => {
    const registry = {
      ...seriesData,
      window: {
        ...seriesData.window,
        from: "2026-12-24",
        through: "2027-01-15",
      },
    };
    const rows = buildPublishedEvents(
      registry,
      templatesData,
      sourceRegistryData,
    ).filter(
      (e) =>
        e.schedule.seriesId === "loop-boxing-day-2026" ||
        e.schedule.seriesId === "loop-saturday-open-mat",
    );
    expect(rows.map((e) => e.startAt.slice(0, 10))).toEqual([
      "2026-12-26",
      "2027-01-02",
      "2027-01-09",
    ]);
    expect(rows[0]).toMatchObject({
      startAt: "2026-12-26T10:30:00+02:00",
      endAt: "2026-12-26T12:00:00+02:00",
      formats: ["gi", "no-gi"],
      status: "uncertain",
      schedule: {
        exceptionStatus: "confirmation_required",
        secondarySourceUrl: expect.stringContaining("www.openmat.fi/"),
      },
    });
  });

  it("uses an eight-week rolling publication horizon", () => {
    expect(addIsoDays("2026-07-28", PUBLICATION_HORIZON_DAYS)).toBe(
      "2026-09-22",
    );
  });

  it("uses Helsinki daylight-saving offsets for each occurrence", () => {
    expect(helsinkiOffset("2026-10-24", "12:00")).toBe("+03:00");
    expect(helsinkiOffset("2026-10-25", "12:00")).toBe("+02:00");
  });

  it("rebuilds the published file entirely from canonical source data", () => {
    expect(
      buildPublishedEvents(seriesData, templatesData, sourceRegistryData),
    ).toEqual(eventsData);
  });

  it("removes every occurrence when a recurring series is removed", () => {
    const removedSeriesId = "aogg-erottaja-sunday-nogi-open-mat";
    const registry = {
      ...seriesData,
      series: seriesData.series.filter(({ id }) => id !== removedSeriesId),
    };
    const templates = {
      ...templatesData,
      templates: templatesData.templates.filter(
        ({ seriesId }) => seriesId !== removedSeriesId,
      ),
    };

    expect(
      buildPublishedEvents(registry, templates, sourceRegistryData).some(
        ({ schedule }) => schedule.seriesId === removedSeriesId,
      ),
    ).toBe(false);
  });

  it("materializes and cancels exact dated events from the source registry", () => {
    const registryWithExtraDate = structuredClone(sourceRegistryData);
    const gbGym = registryWithExtraDate.venues.find(
      ({ id }) => id === "gb-gym-herttoniemi",
    );
    gbGym.datedOpenMats.push({
      ...gbGym.datedOpenMats[0],
      date: "2028-06-25",
    });

    const withExtraDate = buildPublishedEvents(
      seriesData,
      templatesData,
      registryWithExtraDate,
    );
    expect(
      withExtraDate.some(
        ({ id }) => id === "gb-gym-monthly-open-mat-2028-06-25",
      ),
    ).toBe(true);

    gbGym.datedOpenMats.at(-1).status = "cancelled";
    gbGym.datedOpenMats.at(-1).publishStatus = "cancelled_do_not_publish";
    expect(
      buildPublishedEvents(
        seriesData,
        templatesData,
        registryWithExtraDate,
      ).some(({ id }) => id === "gb-gym-monthly-open-mat-2028-06-25"),
    ).toBe(false);
  });

  it("keeps exact dated events while another recurring series is removed", () => {
    const removedSeriesId = "hjjk-saturday-open-mat";
    const expectedDatedEvents = buildPublishedEvents(
      seriesData,
      templatesData,
      sourceRegistryData,
    ).filter(({ schedule }) => schedule.seriesId === "gb-gym-monthly-open-mat");
    const registry = {
      ...seriesData,
      series: seriesData.series.filter(({ id }) => id !== removedSeriesId),
    };
    const templates = {
      ...templatesData,
      templates: templatesData.templates.filter(
        ({ seriesId }) => seriesId !== removedSeriesId,
      ),
    };

    const events = buildPublishedEvents(
      registry,
      templates,
      sourceRegistryData,
    );
    expect(
      events.filter(
        ({ schedule }) => schedule.seriesId === "gb-gym-monthly-open-mat",
      ),
    ).toEqual(expectedDatedEvents);
  });

  it("omits dated events before the window but keeps its first day and later dates", () => {
    const registry = structuredClone(seriesData);
    registry.window.from = "2026-09-27";
    registry.window.through = "2026-11-22";
    const events = buildPublishedEvents(
      registry,
      templatesData,
      sourceRegistryData,
    );
    expect(
      events
        .filter(
          ({ schedule }) => schedule.seriesId === "gb-gym-monthly-open-mat",
        )
        .map(({ id }) => id),
    ).toEqual([
      "gb-gym-monthly-open-mat-2026-09-27",
      "gb-gym-monthly-open-mat-2026-10-25",
      "gb-gym-monthly-open-mat-2026-12-27",
      "gb-gym-monthly-open-mat-2027-01-31",
      "gb-gym-monthly-open-mat-2027-02-28",
      "gb-gym-monthly-open-mat-2027-04-25",
      "gb-gym-monthly-open-mat-2027-05-30",
      "gb-gym-monthly-open-mat-2027-06-27",
      "gb-gym-monthly-open-mat-2027-08-29",
      "gb-gym-monthly-open-mat-2027-09-26",
      "gb-gym-monthly-open-mat-2027-10-31",
      "gb-gym-monthly-open-mat-2027-11-28",
      "gb-gym-monthly-open-mat-2027-12-26",
    ]);
  });

  it("generates a date-specific AOGG booking link for every occurrence", () => {
    const events = buildPublishedEvents(
      seriesData,
      templatesData,
      sourceRegistryData,
    ).filter(({ schedule }) => schedule.seriesId.startsWith("aogg-"));

    for (const event of events) {
      const source = new URL(event.sourceUrl);
      expect(source.searchParams.get("date")).toBe(event.startAt.slice(0, 10));
      expect(source.searchParams.get("s")).toMatch(/^(1399909|1403054)$/);
    }
  });

  it("publishes HJJK on the next Saturday without a venue conflict", () => {
    const firstHjjkEvent = buildPublishedEvents(
      {
        ...seriesData,
        window: {
          ...seriesData.window,
          from: "2026-09-16",
          through: "2026-11-11",
        },
      },
      templatesData,
      sourceRegistryData,
    ).find(({ schedule }) => schedule.seriesId === "hjjk-saturday-open-mat");

    expect(firstHjjkEvent?.startAt.slice(0, 10)).toBe("2026-09-19");
  });

  it("rejects a display template without a canonical recurring or dated series", () => {
    expect(() =>
      buildPublishedEvents(
        seriesData,
        {
          ...templatesData,
          templates: [
            ...templatesData.templates,
            {
              ...templatesData.templates[0],
              seriesId: "invented-orphan",
            },
          ],
        },
        sourceRegistryData,
      ),
    ).toThrow(/no canonical series/);
  });

  it("rejects a canonical template that would generate invalid event content", () => {
    expect(() =>
      buildPublishedEvents(
        seriesData,
        {
          ...templatesData,
          templates: templatesData.templates.map((template) =>
            template.seriesId === "hjjk-saturday-open-mat"
              ? {
                  ...template,
                  venue: { ...template.venue, postalCode: "invalid" },
                }
              : template,
          ),
        },
        sourceRegistryData,
      ),
    ).toThrow(/postalCode/);
  });
});
