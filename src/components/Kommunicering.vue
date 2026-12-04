<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, useTemplateRef, watch } from "vue";
import {
  FButton,
  FFieldset,
  FLoader,
  FMessageBox,
  FRadioField,
  FStaticField,
  FTextareaField,
  FTextField,
  FTooltip,
  FValidationForm,
} from "@fkui/vue";
import { ensureValidatorsRegistered } from "../config/validation";
import { useKommuniceringStore } from "../stores/KommuniceringStore";
import { fetchKommunicering } from "../utils/fetchKommunicering";
import { fetchUppgiftsbeskrivning } from "../utils/fetchUppgiftsbeskrivning";
import { tillRad } from "../utils/formular";
import { slutforKommunicering } from "../utils/slutforKommunicering";
import { sparaKommunicering } from "../utils/sparaKommunicering";
import { valideraForKlarmarkering, valideraForSpara } from "../utils/validering";
import { hamtaAuthorization } from "../utils/bearerToken";
import { INGA_ERSATTNINGAR, INGEN_HANDLAGGNING, OBEHORIG } from "../meddelanden";
import { Beslutsutfall, KlarmarkeraResultat, Kommuniceringsutfall } from "../types";
import type { ErsattningRad, KommuniceringFormular, Kund } from "../types";

// `authorization` is the logged-in handläggare's token from the portal
// (PORT-FR-03.6): the full Authorization header value, sent unchanged on every
// BFF call. Declared directly on this exposed component — the portal only
// passes it to remotes that declare it.
const { handlaggningId, authorization } = defineProps<{
  handlaggningId?: string | null;
  authorization?: string | null;
}>();

ensureValidatorsRegistered();

const store = useKommuniceringStore();

const formular = reactive<KommuniceringFormular>({
  ersattningar: [],
  motivering: "",
  kommuniceringsutfall: "",
});
/** The form is shown only once there is real underlag behind it. */
const underlagLaddat = ref(false);
const klar = ref(false);
const visaFormular = computed(() => underlagLaddat.value && !klar.value);

/**
 * Where a form error shows: with the form's own error list at the top, or next
 * to the buttons. FValidationForm moves focus to its list when its own
 * validation stops a Klarmarkera, so the message follows it up there; every
 * other error stays where the handläggare clicked and takes focus itself.
 */
const felOverst = ref(false);
const felVidKnappar = useTemplateRef<HTMLElement>("felVidKnappar");

async function flyttaFokusTillFel(): Promise<void> {
  if (!store.error) {
    return;
  }
  await nextTick();
  felVidKnappar.value?.focus();
}

const kundNamn = computed(() =>
  [store.kund?.fornamn, store.kund?.efternamn].filter(Boolean).join(" "),
);

const KON_TEXT: Record<NonNullable<Kund["kon"]>, string> = {
  MAN: "Man",
  KVINNA: "Kvinna",
};

/** Empty when the BFF sends no kön, so the field is left out rather than blank. */
const kundKon = computed(() => {
  const kon = store.kund?.kon;
  return kon ? (KON_TEXT[kon] ?? kon) : "";
});

const BESLUTSUTFALL_ALTERNATIV = [
  { value: Beslutsutfall.JA, label: "Bifall" },
  { value: Beslutsutfall.NEJ, label: "Avslag" },
  { value: Beslutsutfall.FU, label: "FU" },
];

const KOMMUNICERINGSUTFALL_ALTERNATIV = [
  { value: Kommuniceringsutfall.KUND_ACCEPTERAT, label: "Kunden har accepterat" },
  { value: Kommuniceringsutfall.ACCEPTERAT_BESTRIDANDE, label: "Bestridandet accepteras" },
  { value: Kommuniceringsutfall.NEKAT_BESTRIDANDE, label: "Bestridandet nekas" },
];

// FTooltip emits toggle on close as well as on open; only an open with nothing
// fetched yet (or a failed earlier attempt) fetches.
function handleTooltipToggle(event: { isOpen: boolean }): void {
  if (!event.isOpen || store.descriptionLoading || store.uppgiftsbeskrivning) {
    return;
  }
  fetchUppgiftsbeskrivning();
}

/**
 * The ersättning's own values, beslutsutfall included, which stay read-only
 * until the handläggare asks to change them.
 */
type Ersattningsvarden = Omit<ErsattningRad, "ersattningId" | "ersattningstyp">;

function beslutsutfallText(rad: ErsattningRad): string {
  return (
    BESLUTSUTFALL_ALTERNATIV.find((alternativ) => alternativ.value === rad.beslutsutfall)
      ?.label ?? rad.beslutsutfall
  );
}

/**
 * The ersättningar open for editing, by id, each with its values from when
 * editing began so Avbryt can put them back.
 */
const redigeras = reactive(new Map<string, Ersattningsvarden>());

function borjaAndra(rad: ErsattningRad): void {
  const { ersattningId, ersattningstyp: _typ, ...varden } = rad;
  redigeras.set(ersattningId, varden);
}

function avbrytAndring(rad: ErsattningRad): void {
  const ursprung = redigeras.get(rad.ersattningId);
  if (ursprung) {
    Object.assign(rad, ursprung);
  }
  redigeras.delete(rad.ersattningId);
}

/** Spara sits outside the form's validation flow: no kommuniceringsutfall is needed. */
async function handleSpara(): Promise<void> {
  if (!handlaggningId) {
    return;
  }
  felOverst.value = false;
  const valideringsfel = valideraForSpara(formular);
  if (valideringsfel) {
    store.error = valideringsfel;
  } else {
    await sparaKommunicering(handlaggningId, formular);
  }
  await flyttaFokusTillFel();
}

/**
 * Runs on the button's own click, not on submit: FValidationForm swallows a
 * submit that fails its validation, and renders nothing at all when the host's
 * validators do not reach this remote. Reporting from the click always does.
 *
 * The message starts at the top, beside the list FValidationForm shows and
 * focuses if its validation fails. If it passes, handleKlarmarkera runs and
 * moves the message down to the buttons.
 */
function rapporteraValideringsfel(): void {
  felOverst.value = true;
  store.error = valideraForKlarmarkering(formular);
}

async function handleKlarmarkera(): Promise<void> {
  if (!handlaggningId) {
    return;
  }
  // The form's own validation passed, so no list took focus: whatever goes
  // wrong from here, our own checks included, is reported by the buttons.
  felOverst.value = false;
  const resultat = await slutforKommunicering(handlaggningId, formular);
  klar.value = resultat === KlarmarkeraResultat.KLAR;
  if (!klar.value) {
    await flyttaFokusTillFel();
  }
}

// Any edit after a save means the registered data no longer matches the form.
watch(
  formular,
  () => {
    store.sparad = false;
  },
  { deep: true },
);

// Once saved, the changes are what is registered and nothing is left to undo,
// so every successful save locks the rows again — also the one Klarmarkera
// makes before a later step fails. Left open, Avbryt would restore the
// pre-save values and the next Klarmarkera would silently save those.
watch(
  () => store.sparad,
  (sparad) => {
    if (sparad) {
      redigeras.clear();
    }
  },
);

// Watched rather than loaded once on mount: the store is the host's Pinia
// singleton and outlives one mount of this remote, so a stale `sparad` would
// otherwise let Klarmarkera skip the save on the next task. The cleanup aborts
// a superseded load before its replacement touches the store.
// The token is watched too: the portal remounts this component when the
// handläggare changes (PORT-FR-03.7), and should it not, data fetched with the
// previous handläggare's token must not stay on screen.
watch(
  () => [handlaggningId, authorization] as const,
  async ([id, token], _prev, onCleanup) => {
    const controller = new AbortController();
    onCleanup(() => controller.abort());

    store.$reset();
    // After $reset, which clears it along with the rest of the store.
    store.authorization = token || null;
    klar.value = false;
    underlagLaddat.value = false;
    formular.ersattningar = [];
    formular.motivering = "";
    formular.kommuniceringsutfall = "";
    redigeras.clear();
    felOverst.value = false;

    if (!id) {
      store.error = INGEN_HANDLAGGNING;
      return;
    }

    // No token from the prop, the portal's store or the dev env: nothing would
    // be accepted, so say so instead of sending calls to be refused with 401.
    if (!hamtaAuthorization()) {
      store.error = OBEHORIG;
      return;
    }

    const data = await fetchKommunicering(id, controller.signal);
    if (controller.signal.aborted || !data) {
      return;
    }
    if (data.ersattningar.length === 0) {
      store.error = INGA_ERSATTNINGAR;
      return;
    }
    formular.ersattningar = data.ersattningar.map(tillRad);
    underlagLaddat.value = true;
  },
  { immediate: true },
);

// Pinia is the portal's, so don't leave the token behind once this remote is gone.
// onBeforeUnmount, not onUnmounted: when the portal remounts by changing the
// key, Vue sets up the new instance before it runs the old one's unmounted
// hooks, so clearing there would wipe the token the new instance just set.
onBeforeUnmount(() => {
  store.authorization = null;
});
</script>

<template>
  <div class="kommunicering">
    <f-static-field>
      <template #label>Kommunicering</template>
      <template #tooltip>
        <f-tooltip
          screen-reader-text="Läs mer om uppgiften kommunicering"
          header-tag="h2"
          @toggle="handleTooltipToggle"
        >
          <template #header>Läs mer om uppgiften "Kommunicering"</template>
          <template #body>
            <f-loader
              v-if="store.descriptionLoading"
              :show="true"
              :delay="true"
              class="kommunicering__loader"
            >
              Vänligen vänta
            </f-loader>
            <span v-else-if="store.uppgiftsbeskrivning">{{ store.uppgiftsbeskrivning }}</span>
            <span v-else-if="store.descriptionError">Kunde inte hämta uppgiftsbeskrivningen.</span>
            <span v-else>Ingen beskrivning tillgänglig.</span>
          </template>
        </f-tooltip>
      </template>
    </f-static-field>

    <f-loader :show="store.loading" :delay="true" class="kommunicering__loader">
      Vänligen vänta
    </f-loader>

    <!-- With the form showing, errors go next to its buttons instead (below). -->
    <f-message-box v-if="store.error && !visaFormular" type="error" layout="short">
      {{ store.error }}
    </f-message-box>

    <f-message-box v-if="klar" type="success" layout="short">
      Ersättningarna är sparade och uppgiften är klarmarkerad.
    </f-message-box>

    <template v-if="visaFormular">
      <div v-if="kundNamn || kundKon" class="kommunicering__rad">
        <f-static-field v-if="kundNamn">
          <template #label>Kund</template>
          <template #default>{{ kundNamn }}</template>
        </f-static-field>
        <f-static-field v-if="kundKon">
          <template #label>Kön</template>
          <template #default>{{ kundKon }}</template>
        </f-static-field>
      </div>

      <f-validation-form @submit="handleKlarmarkera">
        <template #error-message>
          <p>Gå till fältet som är markerat.</p>
        </template>

        <!-- Directly under FValidationForm's own error list, which takes focus. -->
        <f-message-box
          v-if="store.error && felOverst"
          type="error"
          layout="short"
          class="kommunicering__felmeddelande-overst"
        >
          {{ store.error }}
        </f-message-box>

        <section
          v-for="rad in formular.ersattningar"
          :key="rad.ersattningId"
          class="kommunicering__ersattning"
          :aria-label="`Ersättning ${rad.ersattningstyp}`"
        >
          <div class="kommunicering__huvud">
            <h3 class="kommunicering__rubrik">{{ rad.ersattningstyp }}</h3>
            <f-button
              v-if="redigeras.has(rad.ersattningId)"
              type="button"
              variant="tertiary"
              size="small"
              :disabled="store.saving"
              @click="avbrytAndring(rad)"
            >
              Avbryt<span class="sr-only"> ändring av {{ rad.ersattningstyp }}</span>
            </f-button>
            <f-button
              v-else
              type="button"
              variant="tertiary"
              size="small"
              :disabled="store.saving"
              @click="borjaAndra(rad)"
            >
              Ändra<span class="sr-only"> {{ rad.ersattningstyp }}</span>
            </f-button>
          </div>

          <template v-if="!redigeras.has(rad.ersattningId)">
            <div class="kommunicering__rad">
              <f-static-field>
                <template #label>Period</template>
                <template #default>{{ rad.from }} – {{ rad.tom }}</template>
              </f-static-field>
            </div>
            <div class="kommunicering__rad">
              <f-static-field>
                <template #label>Omfattning</template>
                <template #default>{{ rad.omfattningProcent }} %</template>
              </f-static-field>
              <f-static-field>
                <template #label>Belopp</template>
                <template #default>{{ rad.belopp }} kr</template>
              </f-static-field>
              <f-static-field>
                <template #label>Beräkningsgrund</template>
                <template #default>{{ rad.berakningsgrund }} kr</template>
              </f-static-field>
            </div>
            <div class="kommunicering__rad">
              <f-static-field>
                <template #label>Beslutsutfall</template>
                <template #default>{{ beslutsutfallText(rad) }}</template>
              </f-static-field>
              <f-static-field v-if="rad.beslutsutfall === Beslutsutfall.NEJ">
                <template #label>Avslagsanledning</template>
                <template #default>{{ rad.avslagsanledning || "Ej angiven" }}</template>
              </f-static-field>
            </div>
          </template>

          <template v-else>
            <div class="kommunicering__rad">
              <f-text-field
                v-model="rad.from"
                v-validation.required.date
                :name="`from-${rad.ersattningId}`"
                :disabled="store.saving"
              >
                Från och med
              </f-text-field>
              <f-text-field
                v-model="rad.tom"
                v-validation.required.date
                :name="`tom-${rad.ersattningId}`"
                :disabled="store.saving"
              >
                Till och med
              </f-text-field>
            </div>

            <div class="kommunicering__rad">
              <f-text-field
                v-model="rad.omfattningProcent"
                v-validation.required.integer
                :name="`omfattning-${rad.ersattningId}`"
                :disabled="store.saving"
              >
                Omfattning (%)
              </f-text-field>
              <f-text-field
                v-model="rad.belopp"
                v-validation.required.integer
                :name="`belopp-${rad.ersattningId}`"
                :disabled="store.saving"
              >
                Belopp (kr)
              </f-text-field>
              <f-text-field
                v-model="rad.berakningsgrund"
                v-validation.required.integer
                :name="`berakningsgrund-${rad.ersattningId}`"
                :disabled="store.saving"
              >
                Beräkningsgrund (kr)
              </f-text-field>
            </div>

            <f-fieldset
              horizontal
              :name="`beslutsutfall-${rad.ersattningId}`"
            >
              <template #label>Beslutsutfall</template>
              <template #default="{ sharedName }">
                <f-radio-field
                  v-for="alternativ in BESLUTSUTFALL_ALTERNATIV"
                  :key="alternativ.value"
                  v-model="rad.beslutsutfall"
                  :name="sharedName"
                  :value="alternativ.value"
                  :disabled="store.saving"
                >
                  {{ alternativ.label }}
                </f-radio-field>
              </template>
            </f-fieldset>

            <f-textarea-field
              v-if="rad.beslutsutfall === Beslutsutfall.NEJ"
              v-model="rad.avslagsanledning"
              v-validation.required
              :name="`avslagsanledning-${rad.ersattningId}`"
              :disabled="store.saving"
            >
              Avslagsanledning
            </f-textarea-field>
          </template>
        </section>

        <f-fieldset v-validation.required name="kommuniceringsutfall">
          <template #label>Utfall av kommuniceringen</template>
          <template #default="{ sharedName }">
            <f-radio-field
              v-for="alternativ in KOMMUNICERINGSUTFALL_ALTERNATIV"
              :key="alternativ.value"
              v-model="formular.kommuniceringsutfall"
              :name="sharedName"
              :value="alternativ.value"
              :disabled="store.saving"
            >
              {{ alternativ.label }}
            </f-radio-field>
          </template>
        </f-fieldset>

        <f-textarea-field
          v-model="formular.motivering"
          v-validation.required
          name="motivering"
          :disabled="store.saving"
        >
          Motivering
        </f-textarea-field>

        <!--
          Next to the buttons, so a refused Spara or Klarmarkera answers where
          the handläggare clicked, however many ersättningar sit above. Focusable
          so the message can take focus and be read out.
        -->
        <div
          v-if="store.error && !felOverst"
          ref="felVidKnappar"
          tabindex="-1"
          class="kommunicering__felmeddelande"
        >
          <f-message-box type="error" layout="short">
            {{ store.error }}
          </f-message-box>
        </div>
        <!--
          Yields to the error box: "sparade" next to a failed Klarmarkera reads
          as a contradiction, and the failure is what needs acting on.
        -->
        <f-message-box v-else-if="store.sparad && !store.error" type="success" layout="short">
          Uppgifterna är sparade.
        </f-message-box>

        <div class="kommunicering__knappar">
          <f-button
            type="button"
            variant="secondary"
            size="medium"
            :disabled="store.saving"
            @click="handleSpara"
          >
            Spara
          </f-button>
          <f-button
            type="submit"
            variant="primary"
            size="medium"
            :disabled="store.saving"
            @click="rapporteraValideringsfel"
          >
            Klarmarkera
          </f-button>
        </div>
      </f-validation-form>
    </template>
  </div>
</template>

<style scoped>
.kommunicering__loader {
  margin-top: 2rem !important;
  min-height: 6.25rem;
}

.kommunicering__ersattning {
  margin-bottom: 1.5rem;
  padding: 1rem 1.25rem;
  border: 1px solid #ccc;
  border-radius: 0.35rem;
}

.kommunicering__huvud {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
}

.kommunicering__rubrik {
  margin-top: 0;
}

.kommunicering__rad {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1.5rem;
}

.kommunicering__rad > * {
  flex: 1 1 10rem;
}

.kommunicering__knappar {
  margin-top: 2rem;
  display: flex;
  gap: 0.75rem;
}
</style>
