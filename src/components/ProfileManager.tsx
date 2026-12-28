import { For, Show, createSignal } from 'solid-js';
import { gameStore, gameActions } from '../stores/gameStore';
import { allSessions } from '../utils/history';
import type { Profile } from '../types';
import { Icon } from './Icons';

const ProfileManager = () => {
  const [name, setName] = createSignal('');

  const createProfile = (e: Event) => {
    e.preventDefault();
    if (!name().trim()) return;
    gameActions.setActiveProfile(gameActions.createProfile(name().trim()));
    setName('');
  };

  const deleteProfile = (profile: Profile) => {
    if (confirm(`Delete "${profile.name}" and all of its sessions? This cannot be undone.`)) {
      gameActions.deleteProfile(profile.id);
    }
  };

  const summary = (profile: Profile) => {
    const count = allSessions(profile).length;
    return `${profile.currentNBackLevel}-back, ${count} ${count === 1 ? 'session' : 'sessions'}`;
  };

  return (
    <>
      <ul class="profile-list">
        <For each={gameStore.profiles}>
          {(profile) => (
            <li class="profile-row">
              <button
                type="button"
                class="profile-choice"
                aria-pressed={gameStore.activeProfileId === profile.id}
                onClick={() => gameActions.setActiveProfile(profile.id)}
              >
                <span>
                  <strong>{profile.name}</strong>
                  <small>{summary(profile)}</small>
                </span>
                <Show when={gameStore.activeProfileId === profile.id}><Icon name="check" /></Show>
              </button>
              <Show when={gameStore.profiles.length > 1}>
                <button
                  type="button"
                  class="icon-button"
                  aria-label={`Delete ${profile.name}`}
                  onClick={() => deleteProfile(profile)}
                >
                  <Icon name="trash" />
                </button>
              </Show>
            </li>
          )}
        </For>
      </ul>

      <form class="new-profile" onSubmit={createProfile}>
        <label for="new-profile-name">New profile</label>
        <div>
          <input
            id="new-profile-name"
            type="text"
            placeholder="Name"
            autocomplete="off"
            maxLength={20}
            value={name()}
            onInput={(e) => setName(e.currentTarget.value)}
          />
          <button type="submit" class="secondary-button" disabled={!name().trim()}>Add</button>
        </div>
      </form>
    </>
  );
};

export default ProfileManager;
